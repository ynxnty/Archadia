import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { AdrParsedDocument, Workspace } from '@shared-contracts/domain'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createInMemoryDatabase } from '../db/database'
import { createAdrSettingsRepository } from '../db/repositories/adr-settings'
import { createGithubSyncCacheRepository } from '../db/repositories/github-cache'
import { createSearchRepository } from '../db/repositories/search'
import { createWorkspaceRepository } from '../db/repositories/workspaces'
import { aelSpecComponents } from '../db/schema'
import { createGithubSyncService } from '../github/sync/service'
import { createAdrService } from './adr-service'
import { WorkspaceNotFoundError } from './errors'
import { createSearchService } from './search-service'

const tempDirectories: string[] = []
const openDatabases: Array<{ close: () => void }> = []

afterEach(() => {
  vi.restoreAllMocks()
  for (const database of openDatabases.splice(0)) {
    database.close()
  }
  for (const directory of tempDirectories.splice(0)) {
    rmSync(directory, { recursive: true, force: true })
  }
})

function workspaceFixture(overrides: Partial<Workspace> = {}): Workspace {
  return {
    id: 'workspace-1',
    localPath: '/tmp/archadia-search',
    name: 'archadia',
    owner: 'acme',
    issueIntegrationEnabled: true,
    createdAt: '2026-12-18T00:00:00.000Z',
    lastOpenedAt: '2026-12-18T00:00:00.000Z',
    ...overrides,
  }
}

function setupRepositorySearch() {
  const database = createInMemoryDatabase()
  openDatabases.push(database)
  const workspaceRepository = createWorkspaceRepository(database.db)
  workspaceRepository.create(workspaceFixture())
  database.db
    .insert(aelSpecComponents)
    .values({
      workspaceId: 'workspace-1',
      id: 'renderer_fsd',
      title: 'Renderer FSD',
      statement: 'Presents the cockpit and UI flows',
      description: null,
      parent: null,
      external: false,
      runtime: 'electron_renderer',
      visibility: 'public',
      forbids: [],
    })
    .run()
  const repository = createSearchRepository(database.db)
  repository.indexPullRequests('workspace-1', [
    {
      number: 2,
      title: 'Cockpit canvas wiring',
      state: 'open',
      body: 'Connects the cockpit UI',
      authorLogin: 'bob',
      headRef: 'feature/cockpit',
      baseRef: 'main',
      additions: 3,
      deletions: 1,
      changedFiles: 1,
      htmlUrl: 'https://github.com/acme/archadia/pull/2',
      closedAt: null,
      mergedAt: null,
      updatedAt: null,
    },
  ])
  repository.indexIssues('workspace-1', [
    {
      number: 1,
      title: 'Issue one',
      state: 'open',
      body: 'Cockpit issue body',
      labels: ['type:feat'],
      authorLogin: 'alice',
      htmlUrl: 'https://github.com/acme/archadia/issues/1',
      closedAt: null,
      updatedAt: null,
    },
  ])
  repository.indexAdrs('workspace-1', [
    {
      id: 'ADR-0002',
      title: 'Local search architecture',
      subtitle: 'docs/adr/0002-search.md',
      body: 'The cockpit uses SQLite FTS5 while offline.',
    },
  ])
  const service = createSearchService({
    repository,
    findWorkspace: (id) => workspaceRepository.findById(id),
  })
  return { database, repository, service, workspaceRepository }
}

describe('offline FTS5 search service', () => {
  it('searches Components, PRs, Issues, and ADRs together without using the network', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('offline'))
    const { service } = setupRepositorySearch()

    const result = await service.query('workspace-1', 'cockpit')

    expect(fetchSpy).not.toHaveBeenCalled()
    expect(result.workspaceId).toBe('workspace-1')
    expect(result.query).toBe('cockpit')
    expect(result.results.map((entry) => entry.kind).sort()).toEqual([
      'adr',
      'component',
      'issue',
      'pull_request',
    ])
    expect(result.results).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ kind: 'component', id: 'renderer_fsd' }),
        expect.objectContaining({ kind: 'pull_request', id: '2', number: 2 }),
        expect.objectContaining({ kind: 'issue', id: '1', number: 1 }),
        expect.objectContaining({ kind: 'adr', id: 'ADR-0002' }),
      ]),
    )

    await expect(service.query('workspace-1', 'cockpit', 2)).resolves.toMatchObject({
      results: expect.any(Array),
    })
    expect((await service.query('workspace-1', 'cockpit', 2)).results).toHaveLength(2)
    await expect(service.query('workspace-1', '   ')).resolves.toEqual({
      workspaceId: 'workspace-1',
      query: '',
      results: [],
    })
  })

  it('replaces indexed entries when ADR, PR, or Issue content updates', async () => {
    const { repository, service } = setupRepositorySearch()

    repository.indexAdrs('workspace-1', [
      {
        id: 'ADR-0002',
        title: 'Keyboard navigation',
        subtitle: 'docs/adr/0002-search.md',
        body: 'Replaced with command palette shortcuts.',
      },
    ])
    await expect(service.query('workspace-1', 'offline')).resolves.toMatchObject({ results: [] })
    await expect(service.query('workspace-1', 'shortcuts')).resolves.toMatchObject({
      results: [expect.objectContaining({ kind: 'adr', title: 'Keyboard navigation' })],
    })

    repository.replaceEntries('workspace-1', 'pull_request', [])
    await expect(service.query('workspace-1', 'Cockpit canvas wiring')).resolves.toMatchObject({
      results: [],
    })
  })

  it('throws a typed not found error for an unknown workspace', async () => {
    const { service } = setupRepositorySearch()
    await expect(service.query('missing', 'cockpit')).rejects.toBeInstanceOf(WorkspaceNotFoundError)
  })
})

function parsedAdr(document: { fileName: string; content: string }): AdrParsedDocument {
  const title = document.content
    .split('\n')
    .find((line) => line.startsWith('# '))
    ?.slice(2)
    .trim()
  return {
    title: title ?? document.fileName,
    status: 'accepted',
    date: null,
    format: 'nygard',
    parsed: true,
    components: [],
    context: 'Context',
    decision: 'Decision',
    consequences: { positive: [], tradeoffs: [] },
    diagrams: [],
  }
}

describe('search indexing integration', () => {
  it('indexes and re-indexes ADRs when they are loaded', async () => {
    const root = mkdtempSync(join(tmpdir(), 'archadia-search-adr-'))
    tempDirectories.push(root)
    mkdirSync(join(root, 'docs', 'adr'), { recursive: true })
    const adrPath = join(root, 'docs', 'adr', '0001-search.md')
    writeFileSync(adrPath, '# First ADR title\n\nContains uniquewordalpha body.\n', 'utf8')

    const database = createInMemoryDatabase()
    openDatabases.push(database)
    const workspaceRepository = createWorkspaceRepository(database.db)
    workspaceRepository.create(workspaceFixture({ localPath: root }))
    const searchRepository = createSearchRepository(database.db)
    const adrService = createAdrService({
      findWorkspace: (id) => workspaceRepository.findById(id),
      settings: createAdrSettingsRepository(database.db),
      parseDocuments: async ({ documents }) => documents.map(parsedAdr),
      searchIndex: searchRepository,
    })
    const searchService = createSearchService({
      repository: searchRepository,
      findWorkspace: (id) => workspaceRepository.findById(id),
    })

    await adrService.list('workspace-1')
    await expect(searchService.query('workspace-1', 'uniquewordalpha')).resolves.toMatchObject({
      results: [expect.objectContaining({ kind: 'adr', id: 'ADR-0001' })],
    })

    writeFileSync(adrPath, '# Second ADR title\n\nContains uniquewordbeta body.\n', 'utf8')
    await adrService.list('workspace-1')
    await expect(searchService.query('workspace-1', 'uniquewordalpha')).resolves.toMatchObject({
      results: [],
    })
    await expect(searchService.query('workspace-1', 'uniquewordbeta')).resolves.toMatchObject({
      results: [
        expect.objectContaining({ kind: 'adr', id: 'ADR-0001', title: 'Second ADR title' }),
      ],
    })
  })

  it('indexes issues and pull requests on GitHub sync and updates them on later syncs', async () => {
    const database = createInMemoryDatabase()
    openDatabases.push(database)
    const workspaceRepository = createWorkspaceRepository(database.db)
    workspaceRepository.create(workspaceFixture())
    const searchRepository = createSearchRepository(database.db)

    let issues: Array<{
      number: number
      title: string
      state: 'open'
      body: string
      labels: Array<{ name: string }>
      user: { login: string }
      assignees: Array<{ login: string }>
      html_url: string
    }> = [
      {
        number: 1,
        title: 'First issue title',
        state: 'open',
        body: 'issueuniquewordone',
        labels: [],
        user: { login: 'alice' },
        assignees: [],
        html_url: 'https://github.com/acme/archadia/issues/1',
      },
    ]
    let pulls: Array<{
      number: number
      title: string
      state: 'open'
      body: string
      user: { login: string }
      head: { ref: string }
      base: { ref: string }
      additions: number
      deletions: number
      changed_files: number
      html_url: string
    }> = [
      {
        number: 2,
        title: 'First PR title',
        state: 'open',
        body: 'pruniquewordone',
        user: { login: 'bob' },
        head: { ref: 'feature/a' },
        base: { ref: 'main' },
        additions: 1,
        deletions: 0,
        changed_files: 1,
        html_url: 'https://github.com/acme/archadia/pull/2',
      },
    ]
    const restClient = {
      fetchIssues: async () => ({
        kind: 'ok' as const,
        data: issues,
        etag: null,
      }),
      fetchPullRequests: async () => ({
        kind: 'ok' as const,
        data: pulls,
        etag: null,
      }),
      fetchIssueDetail: async () => ({ kind: 'error' as const, status: 404, message: 'unused' }),
      fetchPullRequestFiles: async () => ({
        kind: 'ok' as const,
        data: { files: [], exceedsFileLimit: false },
        etag: null,
      }),
      fetchClosingIssuesReferences: async () => ({
        kind: 'ok' as const,
        data: [],
        etag: null,
      }),
    }
    const githubSyncService = createGithubSyncService({
      cache: createGithubSyncCacheRepository(database.db),
      restClient,
      findWorkspace: (id) => workspaceRepository.findById(id),
      listWorkspaces: () => workspaceRepository.list(),
      searchIndex: searchRepository,
    })
    const searchService = createSearchService({
      repository: searchRepository,
      findWorkspace: (id) => workspaceRepository.findById(id),
    })

    await githubSyncService.syncWorkspace('workspace-1')
    await expect(searchService.query('workspace-1', 'issueuniquewordone')).resolves.toMatchObject({
      results: [expect.objectContaining({ kind: 'issue', id: '1' })],
    })
    await expect(searchService.query('workspace-1', 'pruniquewordone')).resolves.toMatchObject({
      results: [expect.objectContaining({ kind: 'pull_request', id: '2' })],
    })

    issues = [
      {
        ...issues[0],
        number: 1,
        title: 'Updated issue title',
        body: 'issueuniquewordtwo',
      } as (typeof issues)[number],
    ]
    pulls = [
      {
        ...pulls[0],
        number: 2,
        title: 'Updated PR title',
        body: 'pruniquewordtwo',
      } as (typeof pulls)[number],
    ]
    await githubSyncService.syncWorkspace('workspace-1')
    await expect(searchService.query('workspace-1', 'uniquewordone')).resolves.toMatchObject({
      results: [],
    })
    await expect(searchService.query('workspace-1', 'issueuniquewordtwo')).resolves.toMatchObject({
      results: [expect.objectContaining({ kind: 'issue', title: 'Updated issue title' })],
    })
    await expect(searchService.query('workspace-1', 'pruniquewordtwo')).resolves.toMatchObject({
      results: [expect.objectContaining({ kind: 'pull_request', title: 'Updated PR title' })],
    })
  })
})
