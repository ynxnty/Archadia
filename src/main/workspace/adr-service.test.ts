import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { AdrParsedDocument } from '@shared-contracts/domain'
import { afterEach, describe, expect, it } from 'vitest'
import { createInMemoryDatabase } from '../db/database'
import { createAdrSettingsRepository } from '../db/repositories/adr-settings'
import { createWorkspaceRepository } from '../db/repositories/workspaces'
import { createAdrService } from './adr-service'
import { AdrNotFoundError, InvalidAdrDirectoryError, WorkspaceNotFoundError } from './errors'

const tempDirectories: string[] = []
const openDatabases: Array<{ close: () => void }> = []

afterEach(() => {
  for (const database of openDatabases.splice(0)) {
    database.close()
  }
  for (const directory of tempDirectories.splice(0)) {
    rmSync(directory, { recursive: true, force: true })
  }
})

function createWorkspaceDir(files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), 'archadia-adr-'))
  tempDirectories.push(root)
  for (const [relativePath, contents] of Object.entries(files)) {
    const target = join(root, relativePath)
    mkdirSync(join(target, '..'), { recursive: true })
    writeFileSync(target, contents, 'utf8')
  }
  return root
}

function parsedDocument(overrides: Partial<AdrParsedDocument>): AdrParsedDocument {
  return {
    title: 'ADR title',
    status: 'accepted',
    date: '2026-12-18',
    format: 'madr',
    parsed: true,
    components: [],
    context: 'Context text',
    decision: 'Decision text',
    consequences: { positive: ['Positive'], tradeoffs: ['Tradeoff'] },
    diagrams: [],
    ...overrides,
  }
}

function setup(
  files: Record<string, string>,
  options: {
    rootPath?: string
    aelComponents?: Parameters<typeof createAdrService>[0]['getAelComponents']
    madrExtraComponents?: string[]
  } = {},
) {
  const root = options.rootPath ?? createWorkspaceDir(files)
  const database = createInMemoryDatabase()
  openDatabases.push(database)
  const workspaceRepository = createWorkspaceRepository(database.db)
  workspaceRepository.create({
    id: 'workspace-1',
    localPath: root,
    name: 'archadia',
    owner: 'ynxnty',
    issueIntegrationEnabled: true,
    createdAt: '2026-12-18T00:00:00.000Z',
    lastOpenedAt: '2026-12-18T00:00:00.000Z',
  })
  const settings = createAdrSettingsRepository(database.db)
  const parseDocuments = async ({
    documents,
  }: {
    documents: readonly { fileName: string; content: string }[]
  }) =>
    documents.map((document) => {
      if (document.fileName === '0012-madr.md') {
        return parsedDocument({
          title: 'MADR decision',
          status: 'proposed',
          date: '2026-12-10',
          components: ['orpc_bridge', 'keychain_vault', ...(options.madrExtraComponents ?? [])],
          context: 'MADR context',
          decision: 'MADR decision',
          consequences: { positive: ['MADR good'], tradeoffs: ['MADR bad'] },
          diagrams: [
            {
              index: 0,
              kind: 'sequence',
              source: 'sequenceDiagram\n  A->>B: Hello',
              supported: true,
              unsupportedSyntax: [],
              sequence: {
                actors: [
                  { id: 'A', label: 'A' },
                  { id: 'B', label: 'B' },
                ],
                steps: [{ from: 'A', to: 'B', label: 'Hello' }],
              },
            },
          ],
        })
      }
      if (document.fileName === '0001-nygard.md') {
        return parsedDocument({
          title: 'Nygard decision',
          status: 'accepted',
          date: null,
          format: 'nygard',
          context: 'Nygard context',
          decision: 'Nygard decision',
          consequences: { positive: ['Nygard positive'], tradeoffs: [] },
        })
      }
      if (document.fileName === '0042-unstructured.md') {
        return parsedDocument({
          title: 'Unstructured notes',
          status: null,
          date: null,
          format: 'unparsed',
          parsed: false,
          components: ['renderer_fsd'],
          context: null,
          decision: null,
          consequences: { positive: [], tradeoffs: [] },
        })
      }
      if (document.fileName === '0008-custom.md') {
        return parsedDocument({ title: 'Custom decision', format: 'nygard' })
      }
      return parsedDocument({ title: document.fileName })
    })

  const service = createAdrService({
    findWorkspace: (id) => workspaceRepository.findById(id),
    settings,
    parseDocuments,
    ...(options.aelComponents ? { getAelComponents: options.aelComponents } : {}),
  })
  return { root, database, workspaceRepository, settings, service }
}

const baseFiles = {
  'docs/adr/0012-madr.md': '# MADR decision\n\n## Context\n...\n',
  'docs/adr/0001-nygard.md': '# Nygard decision\n\n## Context\n...\n',
  'docs/adr/0042-unstructured.md': '# Unstructured notes\n',
  'docs/adr/README.md': '# Not an ADR\n',
  'docs/adr/999-not-four-digits.md': '# Not an ADR\n',
  'docs/adr/0013-not-markdown.txt': '# Not an ADR\n',
  'docs/adr/nested/0010-nested.md': '# Nested ADR ignored\n',
  'docs/decisions/0002-lower-priority.md': '# Lower priority\n',
}

describe('ADR service', () => {
  it('detects conventional directories in order and lists NNNN- direct Markdown files', async () => {
    const { service, root } = setup(baseFiles)

    const directory = await service.directory('workspace-1')
    expect(directory).toEqual({
      workspaceId: 'workspace-1',
      configuredDirectory: null,
      detectedDirectory: 'docs/adr',
      directory: 'docs/adr',
    })

    const result = await service.list('workspace-1')
    expect(result).toEqual({
      workspaceId: 'workspace-1',
      directory: 'docs/adr',
      adrs: [
        {
          id: 'ADR-0042',
          number: 42,
          fileName: '0042-unstructured.md',
          filePath: 'docs/adr/0042-unstructured.md',
          title: 'Unstructured notes',
          status: null,
          date: null,
          format: 'unparsed',
          parsed: false,
          components: ['renderer_fsd'],
          componentWarnings: [],
        },
        {
          id: 'ADR-0012',
          number: 12,
          fileName: '0012-madr.md',
          filePath: 'docs/adr/0012-madr.md',
          title: 'MADR decision',
          status: 'proposed',
          date: '2026-12-10',
          format: 'madr',
          parsed: true,
          components: ['orpc_bridge', 'keychain_vault'],
          componentWarnings: [],
        },
        {
          id: 'ADR-0001',
          number: 1,
          fileName: '0001-nygard.md',
          filePath: 'docs/adr/0001-nygard.md',
          title: 'Nygard decision',
          status: 'accepted',
          date: null,
          format: 'nygard',
          parsed: true,
          components: [],
          componentWarnings: [],
        },
      ],
    })
    expect(root).toBeTruthy()

    const detail = await service.detail('workspace-1', 'ADR-0012')
    expect(detail).toMatchObject({
      id: 'ADR-0012',
      filePath: 'docs/adr/0012-madr.md',
      content: baseFiles['docs/adr/0012-madr.md'],
      context: 'MADR context',
      decision: 'MADR decision',
      consequences: { positive: ['MADR good'], tradeoffs: ['MADR bad'] },
      diagrams: [
        expect.objectContaining({
          kind: 'sequence',
          supported: true,
          sequence: expect.objectContaining({
            steps: [{ from: 'A', to: 'B', label: 'Hello' }],
          }),
        }),
      ],
    })
  })

  it('returns an empty list when no conventional ADR directory exists', async () => {
    const { service } = setup({ 'README.md': '# Empty repository\n' })
    await expect(service.list('workspace-1')).resolves.toEqual({
      workspaceId: 'workspace-1',
      directory: null,
      adrs: [],
    })
  })

  it('persists a workspace ADR directory override and resolves it before convention', async () => {
    const { service, database, workspaceRepository, root } = setup({
      ...baseFiles,
      'custom/adr/0008-custom.md': '# Custom decision\n',
    })

    const updated = await service.setDirectory('workspace-1', ' custom/adr/ ')
    expect(updated).toEqual({
      workspaceId: 'workspace-1',
      configuredDirectory: 'custom/adr',
      detectedDirectory: 'docs/adr',
      directory: 'custom/adr',
    })

    const reloadedService = createAdrService({
      findWorkspace: (id) => workspaceRepository.findById(id),
      settings: createAdrSettingsRepository(database.db),
      parseDocuments: async ({ documents }) =>
        documents.map((document) => parsedDocument({ title: document.fileName })),
    })
    const customList = await reloadedService.list('workspace-1')
    expect(customList.directory).toBe('custom/adr')
    expect(customList.adrs.map((adr) => adr.id)).toEqual(['ADR-0008'])
    expect(customList.adrs[0]?.filePath).toBe('custom/adr/0008-custom.md')

    const absoluteInside = join(root, 'docs', 'decisions')
    const absoluteInfo = await service.setDirectory('workspace-1', absoluteInside)
    expect(absoluteInfo.configuredDirectory).toBe('docs/decisions')

    const resetInfo = await service.setDirectory('workspace-1', null)
    expect(resetInfo).toMatchObject({
      configuredDirectory: null,
      directory: 'docs/adr',
    })
  })

  it('rejects overrides that escape the workspace', async () => {
    const { service } = setup(baseFiles)
    await expect(service.setDirectory('workspace-1', '../outside')).rejects.toBeInstanceOf(
      InvalidAdrDirectoryError,
    )
    await expect(service.setDirectory('workspace-1', '/tmp/outside-adr')).rejects.toBeInstanceOf(
      InvalidAdrDirectoryError,
    )
  })

  it('throws typed not found errors for missing workspaces and ADRs', async () => {
    const { service } = setup(baseFiles)
    await expect(service.list('missing')).rejects.toBeInstanceOf(WorkspaceNotFoundError)
    await expect(service.detail('workspace-1', 'ADR-9999')).rejects.toBeInstanceOf(AdrNotFoundError)
  })
})

describe('ADR Component Links', () => {
  function aelComponents() {
    return [
      {
        id: 'orpc_bridge',
        title: 'oRPC Bridge',
        statement: 'Bridge',
        description: null,
        parent: null,
        external: false,
        runtime: 'electron_bridge',
        visibility: null,
        forbids: [],
      },
      {
        id: 'keychain_vault',
        title: 'Keychain Vault',
        statement: 'Vault',
        description: null,
        parent: null,
        external: false,
        runtime: 'electron_main',
        visibility: null,
        forbids: [],
      },
    ]
  }

  it('reports unknown component ids as warnings and excludes them from links', async () => {
    const getAelComponents = async () => aelComponents()
    const { service } = setup(baseFiles, {
      aelComponents: getAelComponents,
      madrExtraComponents: ['missing_component'],
    })

    const list = await service.list('workspace-1')
    const madr = list.adrs.find((adr) => adr.id === 'ADR-0012')
    expect(madr?.components).toEqual(['orpc_bridge', 'keychain_vault', 'missing_component'])
    expect(madr?.componentWarnings).toEqual([
      {
        code: 'UNKNOWN_COMPONENT_ID',
        componentId: 'missing_component',
        message: 'Component "missing_component" is not defined in the AEL Spec',
      },
    ])

    const detail = await service.detail('workspace-1', 'ADR-0012')
    expect(detail.componentWarnings).toEqual(madr?.componentWarnings)

    const adrComponents = await service.componentsForAdr('workspace-1', 'ADR-0012')
    expect(adrComponents).toEqual({
      workspaceId: 'workspace-1',
      adrId: 'ADR-0012',
      components: [
        {
          componentId: 'orpc_bridge',
          title: 'oRPC Bridge',
          statement: 'Bridge',
          parent: null,
          external: false,
        },
        {
          componentId: 'keychain_vault',
          title: 'Keychain Vault',
          statement: 'Vault',
          parent: null,
          external: false,
        },
      ],
      warnings: [
        {
          code: 'UNKNOWN_COMPONENT_ID',
          componentId: 'missing_component',
          message: 'Component "missing_component" is not defined in the AEL Spec',
        },
      ],
    })
  })

  it('returns component ADRs from declared frontmatter links', async () => {
    const { service } = setup(baseFiles, { aelComponents: async () => aelComponents() })

    const result = await service.adrsForComponent('workspace-1', 'orpc_bridge')
    expect(result.workspaceId).toBe('workspace-1')
    expect(result.componentId).toBe('orpc_bridge')
    expect(result.adrs.map((adr) => adr.id)).toEqual(['ADR-0012'])

    await expect(service.adrsForComponent('workspace-1', 'missing_component')).resolves.toEqual({
      workspaceId: 'workspace-1',
      componentId: 'missing_component',
      adrs: [],
    })
  })

  it('does not warn or create links in a workspace without an AEL Spec', async () => {
    const { service } = setup(baseFiles, {
      aelComponents: async () => null,
      madrExtraComponents: ['missing_component'],
    })

    const list = await service.list('workspace-1')
    const madr = list.adrs.find((adr) => adr.id === 'ADR-0012')
    expect(madr?.components).toEqual(['orpc_bridge', 'keychain_vault', 'missing_component'])
    expect(madr?.componentWarnings).toEqual([])

    await expect(service.componentsForAdr('workspace-1', 'ADR-0012')).resolves.toEqual({
      workspaceId: 'workspace-1',
      adrId: 'ADR-0012',
      components: [],
      warnings: [],
    })
    await expect(service.adrsForComponent('workspace-1', 'orpc_bridge')).resolves.toEqual({
      workspaceId: 'workspace-1',
      componentId: 'orpc_bridge',
      adrs: [],
    })
  })
})
