import type { Workspace } from '@shared-contracts/domain'
import { describe, expect, it, vi } from 'vitest'
import { createInMemoryDatabase } from '../../db/database'
import { createGithubSyncCacheRepository } from '../../db/repositories/github-cache'
import { createWorkspaceRepository } from '../../db/repositories/workspaces'
import { createGithubRestClient } from '../client/rest-client'
import { createGithubSyncService } from './service'

const workspace: Workspace = {
  id: 'ws-1',
  localPath: '/tmp/acme/archadia',
  name: 'archadia',
  owner: 'acme',
  issueIntegrationEnabled: true,
  createdAt: '2026-12-01T00:00:00.000Z',
  lastOpenedAt: '2026-12-01T00:00:00.000Z',
}

const rawIssues = [
  {
    number: 1,
    title: 'Open issue',
    state: 'open',
    body: 'Open issue body',
    labels: [{ name: 'bug' }, { name: 'type:fix' }],
    user: { login: 'alice' },
    html_url: 'https://github.com/acme/archadia/issues/1',
    closed_at: null,
    updated_at: '2026-12-17T00:00:00.000Z',
  },
  {
    number: 2,
    title: 'Recently closed issue',
    state: 'closed',
    body: null,
    labels: [],
    user: { login: 'bob' },
    html_url: 'https://github.com/acme/archadia/issues/2',
    closed_at: '2026-12-10T00:00:00.000Z',
    updated_at: '2026-12-10T00:00:00.000Z',
  },
  {
    number: 3,
    title: 'Old closed issue',
    state: 'closed',
    body: '',
    labels: [],
    user: { login: 'carol' },
    html_url: 'https://github.com/acme/archadia/issues/3',
    closed_at: '2026-10-01T00:00:00.000Z',
    updated_at: '2026-10-01T00:00:00.000Z',
  },
  {
    number: 4,
    title: 'Pull request returned by issues endpoint',
    state: 'open',
    body: '',
    labels: [],
    user: { login: 'alice' },
    html_url: 'https://github.com/acme/archadia/pull/4',
    closed_at: null,
    updated_at: '2026-12-17T00:00:00.000Z',
    pull_request: { url: 'https://api.github.com/repos/acme/archadia/pulls/4' },
  },
]

const rawPullRequests = [
  {
    number: 10,
    title: 'Open pull request',
    state: 'open',
    body: 'Open PR body',
    user: { login: 'alice' },
    head: { ref: 'feature/a' },
    base: { ref: 'main' },
    additions: 12,
    deletions: 3,
    changed_files: 2,
    html_url: 'https://github.com/acme/archadia/pull/10',
    closed_at: null,
    merged_at: null,
    updated_at: '2026-12-17T00:00:00.000Z',
  },
  {
    number: 11,
    title: 'Recently merged pull request',
    state: 'closed',
    body: '',
    user: { login: 'bob' },
    head: { ref: 'feature/b' },
    base: { ref: 'main' },
    additions: 1,
    deletions: 0,
    changed_files: 1,
    html_url: 'https://github.com/acme/archadia/pull/11',
    closed_at: '2026-12-01T00:00:00.000Z',
    merged_at: '2026-12-01T00:00:00.000Z',
    updated_at: '2026-12-01T00:00:00.000Z',
  },
  {
    number: 12,
    title: 'Old closed pull request',
    state: 'closed',
    body: '',
    user: { login: 'carol' },
    head: { ref: 'feature/c' },
    base: { ref: 'main' },
    additions: 0,
    deletions: 0,
    changed_files: 0,
    html_url: 'https://github.com/acme/archadia/pull/12',
    closed_at: '2026-09-01T00:00:00.000Z',
    merged_at: null,
    updated_at: '2026-09-01T00:00:00.000Z',
  },
]

function jsonResponse(
  body: unknown,
  options: { status?: number; headers?: Record<string, string> } = {},
): Response {
  const status = options.status ?? 200
  const headers = new Headers(options.headers)
  if (status !== 304 && !headers.has('content-type')) {
    headers.set('content-type', 'application/json')
  }
  if (status === 304 || status === 204) {
    return new Response(null, { status, headers })
  }
  return new Response(JSON.stringify(body), { status, headers })
}

function createSuccessfulFetch(
  options: { etagIssues?: string; etagPulls?: string; requests?: Request[] } = {},
) {
  const issuesEtag = options.etagIssues ?? '"issues-etag-1"'
  const pullsEtag = options.etagPulls ?? '"pulls-etag-1"'
  return vi.fn<typeof fetch>(async (input, init) => {
    const url = String(input)
    const request = new Request(url, { headers: new Headers(init?.headers) })
    options.requests?.push(request)
    const isIssues = new URL(url).pathname.endsWith('/issues')
    const etag = isIssues ? issuesEtag : pullsEtag
    if (request.headers.get('if-none-match') === etag) {
      return jsonResponse(undefined, { status: 304, headers: { etag } })
    }
    return jsonResponse(isIssues ? rawIssues : rawPullRequests, {
      headers: { etag, 'x-ratelimit-remaining': '100' },
    })
  })
}

function setup(options: {
  fetch: typeof fetch
  now: () => Date
  token?: string | null
  workspaces?: Workspace[]
}) {
  const connection = createInMemoryDatabase()
  const workspaceRepository = createWorkspaceRepository(connection.db)
  for (const item of options.workspaces ?? [workspace]) {
    workspaceRepository.create(item)
  }
  const cache = createGithubSyncCacheRepository(connection.db)
  const restClient = createGithubRestClient({
    fetch: options.fetch,
    now: options.now,
    getAccessToken: async () => options.token ?? null,
  })
  const service = createGithubSyncService({
    cache,
    restClient,
    findWorkspace: (id) => workspaceRepository.findById(id),
    listWorkspaces: () => workspaceRepository.list(),
    now: options.now,
  })
  return { connection, workspaceRepository, cache, service }
}

describe('GitHub sync service', () => {
  it('syncs open and recently closed items, filters old closed items, and stores ETags', async () => {
    const requests: Request[] = []
    const fetchMock = createSuccessfulFetch({ requests })
    let currentTime = new Date('2026-12-18T00:00:00.000Z')
    const test = setup({
      fetch: fetchMock,
      now: () => currentTime,
      token: 'secret-token',
    })

    try {
      await expect(test.service.syncWorkspace('ws-1')).resolves.toEqual({
        workspaceId: 'ws-1',
        status: 'synced',
        attemptedAt: '2026-12-18T00:00:00.000Z',
        lastSyncedAt: '2026-12-18T00:00:00.000Z',
      })

      expect(fetchMock).toHaveBeenCalledTimes(2)
      expect(requests[0]?.url).toContain('/repos/acme/archadia/issues?state=all')
      expect(requests[0]?.headers.get('authorization')).toBe('Bearer secret-token')
      expect(requests[0]?.headers.get('if-none-match')).toBeNull()
      expect(requests[1]?.url).toContain('/repos/acme/archadia/pulls?state=all')
      expect(test.cache.getResourceState('ws-1', 'issues')?.etag).toBe('"issues-etag-1"')
      expect(test.cache.getResourceState('ws-1', 'pulls')?.etag).toBe('"pulls-etag-1"')

      const list = test.service.listWorkspaceItems('ws-1')
      expect(list.issues).toEqual([
        {
          number: 1,
          title: 'Open issue',
          state: 'open',
          body: 'Open issue body',
          labels: ['bug', 'type:fix'],
          authorLogin: 'alice',
          htmlUrl: 'https://github.com/acme/archadia/issues/1',
          closedAt: null,
          updatedAt: '2026-12-17T00:00:00.000Z',
        },
        {
          number: 2,
          title: 'Recently closed issue',
          state: 'closed',
          body: '',
          labels: [],
          authorLogin: 'bob',
          htmlUrl: 'https://github.com/acme/archadia/issues/2',
          closedAt: '2026-12-10T00:00:00.000Z',
          updatedAt: '2026-12-10T00:00:00.000Z',
        },
      ])
      expect(list.pullRequests.map((pullRequest) => pullRequest.number)).toEqual([10, 11])
      expect(list.pullRequests[0]).toMatchObject({
        headRef: 'feature/a',
        baseRef: 'main',
        additions: 12,
        deletions: 3,
        changedFiles: 2,
      })
      expect(list.lastSyncedAt).toBe('2026-12-18T00:00:00.000Z')
      expect(list.lastSyncStatus).toBe('synced')
      expect(list.offline).toBe(false)
      expect(list.rateLimited).toBe(false)
      expect(test.service.listOpenPullRequestCounts()).toEqual([
        { workspaceId: 'ws-1', openPullRequestCount: 1 },
      ])

      currentTime = new Date('2026-12-18T00:01:00.000Z')
      requests.length = 0

      await expect(test.service.syncWorkspace('ws-1')).resolves.toEqual({
        workspaceId: 'ws-1',
        status: 'not-modified',
        attemptedAt: '2026-12-18T00:01:00.000Z',
        lastSyncedAt: '2026-12-18T00:01:00.000Z',
      })

      expect(fetchMock).toHaveBeenCalledTimes(4)
      expect(requests[0]?.headers.get('if-none-match')).toBe('"issues-etag-1"')
      expect(requests[1]?.headers.get('if-none-match')).toBe('"pulls-etag-1"')
      expect(test.service.listWorkspaceItems('ws-1').issues).toHaveLength(2)
      expect(test.service.listWorkspaceItems('ws-1').pullRequests).toHaveLength(2)
    } finally {
      test.connection.close()
    }
  })

  it('respects primary rate limits, serves cached data, and resumes after reset', async () => {
    let currentTime = new Date('2026-12-18T00:00:00.000Z')
    const successfulFetch = createSuccessfulFetch()
    const resetAtMs = Date.parse('2026-12-18T00:02:00.000Z')
    let rateLimited = false
    const fetchMock = vi.fn<typeof fetch>(async (input, init) => {
      if (!rateLimited) {
        return successfulFetch(input, init)
      }
      return jsonResponse(
        { message: 'API rate limit exceeded' },
        {
          status: 403,
          headers: {
            'x-ratelimit-remaining': '0',
            'x-ratelimit-reset': String(Math.floor(resetAtMs / 1000)),
          },
        },
      )
    })
    const test = setup({ fetch: fetchMock, now: () => currentTime })

    try {
      await test.service.syncWorkspace('ws-1')
      expect(fetchMock).toHaveBeenCalledTimes(2)

      rateLimited = true
      currentTime = new Date('2026-12-18T00:01:00.000Z')
      await expect(test.service.syncWorkspace('ws-1')).resolves.toMatchObject({
        status: 'rate-limited',
        lastSyncedAt: '2026-12-18T00:00:00.000Z',
      })
      expect(fetchMock).toHaveBeenCalledTimes(3)

      const cached = test.service.listWorkspaceItems('ws-1')
      expect(cached.issues).toHaveLength(2)
      expect(cached.pullRequests).toHaveLength(2)
      expect(cached.rateLimited).toBe(true)
      expect(cached.offline).toBe(false)
      expect(test.service.listOpenPullRequestCounts()).toEqual([
        { workspaceId: 'ws-1', openPullRequestCount: 1 },
      ])

      currentTime = new Date('2026-12-18T00:01:30.000Z')
      await expect(test.service.syncWorkspace('ws-1')).resolves.toMatchObject({
        status: 'rate-limited',
      })
      expect(fetchMock).toHaveBeenCalledTimes(3)

      rateLimited = false
      currentTime = new Date('2026-12-18T00:02:01.000Z')
      await expect(test.service.syncWorkspace('ws-1')).resolves.toMatchObject({
        status: 'not-modified',
      })
      expect(fetchMock).toHaveBeenCalledTimes(5)
    } finally {
      test.connection.close()
    }
  })

  it('respects secondary rate limits including Retry-After', async () => {
    let currentTime = new Date('2026-12-18T00:00:00.000Z')
    const successfulFetch = createSuccessfulFetch()
    let secondaryLimited = false
    const fetchMock = vi.fn<typeof fetch>(async (input, init) => {
      if (!secondaryLimited) {
        return successfulFetch(input, init)
      }
      return jsonResponse(
        { message: 'You have exceeded a secondary rate limit' },
        { status: 403, headers: { 'retry-after': '90' } },
      )
    })
    const test = setup({ fetch: fetchMock, now: () => currentTime })

    try {
      await test.service.syncWorkspace('ws-1')
      secondaryLimited = true
      currentTime = new Date('2026-12-18T00:05:00.000Z')
      await expect(test.service.syncWorkspace('ws-1')).resolves.toMatchObject({
        status: 'rate-limited',
      })
      expect(fetchMock).toHaveBeenCalledTimes(3)

      currentTime = new Date('2026-12-18T00:06:29.000Z')
      await expect(test.service.syncWorkspace('ws-1')).resolves.toMatchObject({
        status: 'rate-limited',
      })
      expect(fetchMock).toHaveBeenCalledTimes(3)

      secondaryLimited = false
      currentTime = new Date('2026-12-18T00:06:31.000Z')
      await expect(test.service.syncWorkspace('ws-1')).resolves.toMatchObject({
        status: 'not-modified',
      })
      expect(fetchMock).toHaveBeenCalledTimes(5)
    } finally {
      test.connection.close()
    }
  })

  it('returns cached items marked offline when the network request fails', async () => {
    let currentTime = new Date('2026-12-18T00:00:00.000Z')
    const successfulFetch = createSuccessfulFetch()
    let offline = false
    const fetchMock = vi.fn<typeof fetch>(async (input, init) => {
      if (offline) {
        throw new TypeError('fetch failed')
      }
      return successfulFetch(input, init)
    })
    const test = setup({ fetch: fetchMock, now: () => currentTime })

    try {
      await test.service.syncWorkspace('ws-1')
      offline = true
      currentTime = new Date('2026-12-18T00:01:00.000Z')

      await expect(test.service.syncWorkspace('ws-1')).resolves.toEqual({
        workspaceId: 'ws-1',
        status: 'offline',
        attemptedAt: '2026-12-18T00:01:00.000Z',
        lastSyncedAt: '2026-12-18T00:00:00.000Z',
      })

      const list = test.service.listWorkspaceItems('ws-1')
      expect(list.offline).toBe(true)
      expect(list.rateLimited).toBe(false)
      expect(list.issues).toHaveLength(2)
      expect(list.pullRequests).toHaveLength(2)
      expect(list.lastSyncedAt).toBe('2026-12-18T00:00:00.000Z')
    } finally {
      test.connection.close()
    }
  })

  it('skips workspaces without GitHub integration and reports counts for all workspaces', async () => {
    const fetchMock = createSuccessfulFetch()
    const localWorkspace: Workspace = {
      ...workspace,
      id: 'ws-local',
      localPath: '/tmp/local/repo',
      name: 'repo',
      owner: null,
      issueIntegrationEnabled: false,
    }
    const test = setup({
      fetch: fetchMock,
      now: () => new Date('2026-12-18T00:00:00.000Z'),
      workspaces: [workspace, localWorkspace],
    })

    try {
      await expect(test.service.syncWorkspace('ws-local')).resolves.toMatchObject({
        workspaceId: 'ws-local',
        status: 'skipped',
        lastSyncedAt: null,
      })
      expect(fetchMock).not.toHaveBeenCalled()

      await test.service.syncWorkspace('ws-1')
      expect(test.service.listOpenPullRequestCounts()).toEqual([
        { workspaceId: 'ws-1', openPullRequestCount: 1 },
        { workspaceId: 'ws-local', openPullRequestCount: 0 },
      ])
    } finally {
      test.connection.close()
    }
  })
})
