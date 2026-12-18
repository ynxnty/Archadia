import type { GithubPullRequest, Workspace } from '@shared-contracts/domain'
import { describe, expect, it, vi } from 'vitest'
import { createInMemoryDatabase } from '../../db/database'
import { createGithubSyncCacheRepository } from '../../db/repositories/github-cache'
import { createWorkspaceRepository } from '../../db/repositories/workspaces'
import { createGithubRestClient } from '../client/rest-client'
import { GithubRequestError, GithubWorkspaceNotFoundError } from '../errors'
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

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

function pullFile(index: number) {
  return {
    filename: `src/file-${index}.ts`,
    previous_filename: index === 0 ? 'src/old-file.ts' : undefined,
    status: index === 0 ? 'renamed' : 'modified',
    additions: 2,
    deletions: 1,
    changes: 3,
  }
}

function createFilesFetch(options: { extraOnPage31?: number } = {}) {
  return vi.fn<typeof fetch>(async (input) => {
    const url = new URL(String(input))
    if (url.pathname.endsWith('/pulls/2/files')) {
      const page = Number(url.searchParams.get('page') ?? '1')
      if (page <= 30) {
        return jsonResponse(
          Array.from({ length: 100 }, (_, index) => pullFile((page - 1) * 100 + index)),
        )
      }
      return jsonResponse(
        Array.from({ length: options.extraOnPage31 ?? 0 }, (_, index) => pullFile(3000 + index)),
      )
    }
    if (url.pathname.endsWith('/issues/5')) {
      return jsonResponse({
        number: 5,
        title: 'Detailed issue',
        state: 'open',
        body: 'Issue body',
        labels: [{ name: 'type:feat' }, { name: 'area:github' }],
        user: { login: 'alice' },
        assignees: [{ login: 'bob' }, { login: 'carol' }],
        html_url: 'https://github.com/acme/archadia/issues/5',
        closed_at: null,
        updated_at: '2026-12-18T00:00:00.000Z',
      })
    }
    return jsonResponse({ message: 'not mocked' }, 404)
  })
}

function setup(
  options: { fetch: typeof fetch; workspaces?: Workspace[]; cachedPulls?: GithubPullRequest[] } = {
    fetch: createFilesFetch(),
  },
) {
  const connection = createInMemoryDatabase()
  const workspaceRepository = createWorkspaceRepository(connection.db)
  for (const item of options.workspaces ?? [workspace]) {
    workspaceRepository.create(item)
  }
  const cache = createGithubSyncCacheRepository(connection.db)
  if (options.cachedPulls) {
    cache.applyPullRequestsSync('ws-1', options.cachedPulls, null, '2026-12-18T00:00:00.000Z')
  }
  const restClient = createGithubRestClient({
    fetch: options.fetch,
    getAccessToken: async () => 'token',
  })
  const service = createGithubSyncService({
    cache,
    restClient,
    findWorkspace: (id) => workspaceRepository.findById(id),
    listWorkspaces: () => workspaceRepository.list(),
  })
  return { connection, cache, service }
}

describe('GitHub PR files and issue details', () => {
  it('caps pull request files at 3,000 and reports when the limit is not exceeded', async () => {
    const fetchMock = createFilesFetch()
    const test = setup({ fetch: fetchMock })

    try {
      const result = await test.service.getPullRequestFiles('ws-1', 2)
      expect(result.files).toHaveLength(3000)
      expect(result.exceedsFileLimit).toBe(false)
      expect(result.files[0]).toEqual({
        filename: 'src/file-0.ts',
        previousFilename: 'src/old-file.ts',
        status: 'renamed',
        additions: 2,
        deletions: 1,
        changes: 3,
      })
      expect(result.files[2999]?.filename).toBe('src/file-2999.ts')
      expect(fetchMock).toHaveBeenCalledTimes(31)
      const lastRequestUrl = String(fetchMock.mock.calls[30]?.[0])
      expect(lastRequestUrl).toContain('page=31')
      expect(lastRequestUrl).toContain('per_page=100')
    } finally {
      test.connection.close()
    }
  })

  it('reports exceedsFileLimit when files exist beyond 3,000 or the cached PR says so', async () => {
    const fetchMock = createFilesFetch({ extraOnPage31: 1 })
    const test = setup({ fetch: fetchMock })

    try {
      const result = await test.service.getPullRequestFiles('ws-1', 2)
      expect(result.files).toHaveLength(3000)
      expect(result.exceedsFileLimit).toBe(true)
    } finally {
      test.connection.close()
    }

    const cachedTest = setup({
      fetch: createFilesFetch(),
      cachedPulls: [
        {
          number: 2,
          title: 'Large PR',
          state: 'open',
          body: '',
          authorLogin: 'alice',
          headRef: 'feature/large',
          baseRef: 'main',
          additions: 1,
          deletions: 1,
          changedFiles: 3001,
          htmlUrl: 'https://github.com/acme/archadia/pull/2',
          closedAt: null,
          mergedAt: null,
          updatedAt: null,
        },
      ],
    })
    try {
      const result = await cachedTest.service.getPullRequestFiles('ws-1', 2)
      expect(result.exceedsFileLimit).toBe(true)
    } finally {
      cachedTest.connection.close()
    }
  })

  it('returns issue details with assignees and maps failures to typed errors', async () => {
    const test = setup({ fetch: createFilesFetch() })

    try {
      await expect(test.service.getIssueDetail('ws-1', 5)).resolves.toEqual({
        number: 5,
        title: 'Detailed issue',
        state: 'open',
        body: 'Issue body',
        labels: ['type:feat', 'area:github'],
        authorLogin: 'alice',
        assignees: ['bob', 'carol'],
        htmlUrl: 'https://github.com/acme/archadia/issues/5',
        closedAt: null,
        updatedAt: '2026-12-18T00:00:00.000Z',
      })

      await expect(test.service.getIssueDetail('ws-1', 404)).rejects.toBeInstanceOf(
        GithubRequestError,
      )
      await expect(test.service.getIssueDetail('missing', 5)).rejects.toBeInstanceOf(
        GithubWorkspaceNotFoundError,
      )
    } finally {
      test.connection.close()
    }
  })

  it('rejects workspaces without GitHub integration', async () => {
    const test = setup({
      fetch: createFilesFetch(),
      workspaces: [{ ...workspace, issueIntegrationEnabled: false, owner: null }],
    })
    try {
      await expect(test.service.getPullRequestFiles('ws-1', 2)).rejects.toMatchObject({
        kind: 'unavailable',
      })
    } finally {
      test.connection.close()
    }
  })
})
