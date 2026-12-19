import type { Dirent } from 'node:fs'
import { readdir, readFile, stat } from 'node:fs/promises'
import { isAbsolute, join, relative, resolve, sep } from 'node:path'
import {
  ADR_DIRECTORY_CANDIDATES,
  type AdrDetail,
  type AdrDirectoryInfo,
  type AdrListResult,
  type AdrParsedDocument,
  type AdrSummary,
  type Workspace,
} from '@shared-contracts/domain'
import type { AdrSettingsRepository } from '../db/repositories/adr-settings'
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
}

export interface AdrServiceDependencies {
  findWorkspace: (workspaceId: string) => Workspace | undefined
  settings: AdrSettingsRepository
  parseDocuments: (input: {
    readonly documents: readonly AdrDocumentPayload[]
  }) => Promise<readonly AdrParsedDocument[]>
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

  async function loadAdrs(workspace: Workspace, info: AdrDirectoryInfo): Promise<LoadedAdr[]> {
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
        },
      })
    }

    loaded.sort((left, right) => {
      return (
        right.summary.number - left.summary.number ||
        left.summary.id.localeCompare(right.summary.id)
      )
    })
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
      const loaded = await loadAdrs(workspace, info)
      return {
        workspaceId,
        directory: info.directory,
        adrs: loaded.map((entry) => entry.summary),
      }
    },
    detail: async (workspaceId, adrId) => {
      const workspace = requireWorkspace(workspaceId)
      const info = await resolveDirectory(workspace)
      const loaded = await loadAdrs(workspace, info)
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
  }
}
