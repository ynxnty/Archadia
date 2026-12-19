import type { Dirent } from 'node:fs'
import { readdir, readFile, stat } from 'node:fs/promises'
import { isAbsolute, join, relative, resolve, sep } from 'node:path'
import {
  ADR_DIRECTORY_CANDIDATES,
  type AdrComponentsResult,
  type AdrComponentWarning,
  type AdrDetail,
  type AdrDirectoryInfo,
  type AdrLinkedComponent,
  type AdrListResult,
  type AdrParsedDocument,
  type AdrSummary,
  type AelComponent,
  type ComponentAdrsResult,
  type Workspace,
} from '@shared-contracts/domain'
import type { AdrSettingsRepository } from '../db/repositories/adr-settings'
import type { SearchRepository } from '../db/repositories/search'
import { AdrNotFoundError, InvalidAdrDirectoryError, WorkspaceNotFoundError } from './errors'

export interface AdrDocumentPayload {
  readonly fileName: string
  readonly content: string
}

export interface AdrService {
  directory: (workspaceId: string) => Promise<AdrDirectoryInfo>
  setDirectory: (workspaceId: string, directory: string | null) => Promise<AdrDirectoryInfo>
  list: (workspaceId: string) => Promise<AdrListResult>
  detail: (workspaceId: string, adrId: string) => Promise<AdrDetail>
  componentsForAdr: (workspaceId: string, adrId: string) => Promise<AdrComponentsResult>
  adrsForComponent: (workspaceId: string, componentId: string) => Promise<ComponentAdrsResult>
}

export interface AdrServiceDependencies {
  findWorkspace: (workspaceId: string) => Workspace | undefined
  settings: AdrSettingsRepository
  parseDocuments: (input: {
    readonly documents: readonly AdrDocumentPayload[]
  }) => Promise<readonly AdrParsedDocument[]>
  getAelComponents?: (workspaceId: string) => Promise<readonly AelComponent[] | null>
  searchIndex?: Pick<SearchRepository, 'indexAdrs'>
}

const ADR_FILE_PATTERN = /^(\d{4})-.*\.md$/

async function isDirectory(path: string): Promise<boolean> {
  try {
    return (await stat(path)).isDirectory()
  } catch {
    return false
  }
}

async function detectConventionalDirectory(rootPath: string): Promise<string | null> {
  for (const candidate of ADR_DIRECTORY_CANDIDATES) {
    if (await isDirectory(join(rootPath, ...candidate.split('/')))) {
      return candidate
    }
  }
  return null
}

function normalizeConfiguredDirectory(rootPath: string, value: string): string | null {
  const trimmed = value.trim()
  if (trimmed.length === 0) {
    return null
  }
  const absolute = isAbsolute(trimmed) ? resolve(trimmed) : resolve(rootPath, trimmed)
  const rel = relative(rootPath, absolute)
  if (rel.length === 0 || rel.startsWith('..') || isAbsolute(rel)) {
    throw new InvalidAdrDirectoryError()
  }
  return rel.split(sep).join('/').replace(/\/+$/, '')
}

function isMissingDirectoryError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    ((error as { code?: unknown }).code === 'ENOENT' ||
      (error as { code?: unknown }).code === 'ENOTDIR')
  )
}

interface LoadedAdr {
  readonly summary: AdrSummary
  readonly parsed: AdrParsedDocument
  readonly content: string
}

function componentWarnings(
  declaredIds: readonly string[],
  aelComponents: readonly AelComponent[] | null,
): AdrComponentWarning[] {
  if (!aelComponents) {
    return []
  }
  const known = new Set(aelComponents.map((component) => component.id))
  const unknown = new Set<string>()
  for (const id of declaredIds) {
    if (!known.has(id)) {
      unknown.add(id)
    }
  }
  return [...unknown].map((componentId) => ({
    code: 'UNKNOWN_COMPONENT_ID' as const,
    componentId,
    message: `Component "${componentId}" is not defined in the AEL Spec`,
  }))
}

export function createAdrService(dependencies: AdrServiceDependencies): AdrService {
  function requireWorkspace(workspaceId: string): Workspace {
    const workspace = dependencies.findWorkspace(workspaceId)
    if (!workspace) {
      throw new WorkspaceNotFoundError(workspaceId)
    }
    return workspace
  }

  async function resolveDirectory(workspace: Workspace): Promise<AdrDirectoryInfo> {
    const configuredDirectory = dependencies.settings.getDirectory(workspace.id)
    const detectedDirectory = await detectConventionalDirectory(workspace.localPath)
    return {
      workspaceId: workspace.id,
      configuredDirectory,
      detectedDirectory,
      directory: configuredDirectory ?? detectedDirectory,
    }
  }

  async function resolveAelComponents(
    workspaceId: string,
  ): Promise<readonly AelComponent[] | null> {
    if (!dependencies.getAelComponents) {
      return null
    }
    return dependencies.getAelComponents(workspaceId)
  }

  async function loadAdrs(
    workspace: Workspace,
    info: AdrDirectoryInfo,
    aelComponents: readonly AelComponent[] | null,
  ): Promise<LoadedAdr[]> {
    if (!info.directory) {
      return []
    }
    const directoryPath = join(workspace.localPath, ...info.directory.split('/'))
    let entries: Dirent[]
    try {
      entries = await readdir(directoryPath, { withFileTypes: true })
    } catch (error) {
      if (isMissingDirectoryError(error)) {
        return []
      }
      throw error
    }

    const fileNames = entries
      .filter((entry) => entry.isFile() && ADR_FILE_PATTERN.test(entry.name))
      .map((entry) => entry.name)
      .sort((left, right) => left.localeCompare(right))

    if (fileNames.length === 0) {
      return []
    }

    const contents = await Promise.all(
      fileNames.map((fileName) => readFile(join(directoryPath, fileName), 'utf8')),
    )
    const documents: AdrDocumentPayload[] = fileNames.map((fileName, index) => ({
      fileName,
      content: contents[index] ?? '',
    }))
    const parsedDocuments = await dependencies.parseDocuments({ documents })
    if (parsedDocuments.length !== fileNames.length) {
      throw new Error('ADR parser returned an unexpected number of documents')
    }

    const loaded: LoadedAdr[] = []
    for (let index = 0; index < fileNames.length; index += 1) {
      const fileName = fileNames[index]
      const content = contents[index]
      const parsed = parsedDocuments[index]
      const numberMatch = fileName ? ADR_FILE_PATTERN.exec(fileName) : null
      if (!fileName || content === undefined || !parsed || !numberMatch?.[1]) {
        continue
      }
      const number = Number.parseInt(numberMatch[1], 10)
      const id = `ADR-${numberMatch[1]}`
      loaded.push({
        content,
        parsed,
        summary: {
          id,
          number,
          fileName,
          filePath: `${info.directory}/${fileName}`,
          title: parsed.title,
          status: parsed.status,
          date: parsed.date,
          format: parsed.format,
          parsed: parsed.parsed,
          components: parsed.components,
          componentWarnings: componentWarnings(parsed.components, aelComponents),
        },
      })
    }

    loaded.sort((left, right) => {
      return (
        right.summary.number - left.summary.number ||
        left.summary.id.localeCompare(right.summary.id)
      )
    })
    dependencies.searchIndex?.indexAdrs(
      workspace.id,
      loaded.map((entry) => ({
        id: entry.summary.id,
        title: entry.summary.title,
        subtitle: entry.summary.filePath,
        body: entry.content,
      })),
    )
    return loaded
  }

  return {
    directory: async (workspaceId) => {
      return resolveDirectory(requireWorkspace(workspaceId))
    },
    setDirectory: async (workspaceId, directory) => {
      const workspace = requireWorkspace(workspaceId)
      const normalized =
        directory === null ? null : normalizeConfiguredDirectory(workspace.localPath, directory)
      dependencies.settings.setDirectory(workspaceId, normalized)
      return resolveDirectory(workspace)
    },
    list: async (workspaceId) => {
      const workspace = requireWorkspace(workspaceId)
      const info = await resolveDirectory(workspace)
      const aelComponents = await resolveAelComponents(workspaceId)
      const loaded = await loadAdrs(workspace, info, aelComponents)
      return {
        workspaceId,
        directory: info.directory,
        adrs: loaded.map((entry) => entry.summary),
      }
    },
    detail: async (workspaceId, adrId) => {
      const workspace = requireWorkspace(workspaceId)
      const info = await resolveDirectory(workspace)
      const aelComponents = await resolveAelComponents(workspaceId)
      const loaded = await loadAdrs(workspace, info, aelComponents)
      const found = loaded.find((entry) => entry.summary.id === adrId)
      if (!found) {
        throw new AdrNotFoundError(workspaceId, adrId)
      }
      return {
        ...found.summary,
        content: found.content,
        context: found.parsed.context,
        decision: found.parsed.decision,
        consequences: found.parsed.consequences,
        diagrams: found.parsed.diagrams,
      }
    },
    componentsForAdr: async (workspaceId, adrId) => {
      const workspace = requireWorkspace(workspaceId)
      const info = await resolveDirectory(workspace)
      const aelComponents = await resolveAelComponents(workspaceId)
      const loaded = await loadAdrs(workspace, info, aelComponents)
      const found = loaded.find((entry) => entry.summary.id === adrId)
      if (!found) {
        throw new AdrNotFoundError(workspaceId, adrId)
      }
      const knownById = new Map(
        (aelComponents ?? []).map((component) => [component.id, component] as const),
      )
      const linkedComponents: AdrLinkedComponent[] = []
      const seen = new Set<string>()
      for (const componentId of found.summary.components) {
        if (seen.has(componentId)) {
          continue
        }
        seen.add(componentId)
        const component = knownById.get(componentId)
        if (!component) {
          continue
        }
        linkedComponents.push({
          componentId: component.id,
          title: component.title,
          statement: component.statement,
          parent: component.parent,
          external: component.external,
        })
      }
      return {
        workspaceId,
        adrId,
        components: linkedComponents,
        warnings: componentWarnings(found.summary.components, aelComponents),
      }
    },
    adrsForComponent: async (workspaceId, componentId) => {
      const workspace = requireWorkspace(workspaceId)
      const info = await resolveDirectory(workspace)
      const aelComponents = await resolveAelComponents(workspaceId)
      if (!aelComponents?.some((component) => component.id === componentId)) {
        return { workspaceId, componentId, adrs: [] }
      }
      const loaded = await loadAdrs(workspace, info, aelComponents)
      return {
        workspaceId,
        componentId,
        adrs: loaded
          .filter((entry) => entry.summary.components.includes(componentId))
          .map((entry) => entry.summary),
      }
    },
  }
}
