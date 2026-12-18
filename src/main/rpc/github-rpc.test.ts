import { MessageChannel } from 'node:worker_threads'
import { createORPCClient } from '@orpc/client'
import { RPCLink } from '@orpc/client/message-port'
import type { AnyRouter } from '@orpc/server'
import type { AppRpcClient } from '@shared-contracts/rpc'
import { describe, expect, it, vi } from 'vitest'
import { createInMemoryDatabase } from '../db/database'
import { createAppearanceSettingsRepository } from '../db/repositories/appearance-settings'
import { createGithubSyncCacheRepository } from '../db/repositories/github-cache'
import { createWorkspaceRepository } from '../db/repositories/workspaces'
import { createGithubRestClient } from '../github/client/rest-client'
import { createGithubSyncService } from '../github/sync/service'
import { createWorkspaceService } from '../workspace/service'
import { createMainRpcHandler } from './handler'
import { createMainRouter } from './router'

const unauthenticatedStatus = {
  authenticated: false,
  method: 'unauthenticated' as const,
  keyringAvailable: true,
  pat: { configured: false, storage: null },
  ghCli: { available: false, authenticated: false },
}

function jsonResponse(body: unknown, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'content-type': 'application/json', ...headers },
  })
}

function setup() {
  const database = createInMemoryDatabase()
  const workspaceRepository = createWorkspaceRepository(database.db)
  workspaceRepository.create({
    id: 'ws-1',
    localPath: '/tmp/acme/archadia',
    name: 'archadia',
    owner: 'acme',
    issueIntegrationEnabled: true,
    createdAt: '2026-12-01T00:00:00.000Z',
    lastOpenedAt: '2026-12-01T00:00:00.000Z',
  })
  const workspaceService = createWorkspaceService({ repository: workspaceRepository })
  const fetchMock = vi.fn<typeof fetch>(async (input, init) => {
    const url = String(input)
    const request = new Request(url, { headers: new Headers(init?.headers) })
    const isIssues = new URL(url).pathname.endsWith('/issues')
    const etag = isIssues ? '"issues-etag"' : '"pulls-etag"'
    if (request.headers.get('if-none-match') === etag) {
      return new Response(null, { status: 304, headers: { etag } })
    }
    if (isIssues) {
      return jsonResponse(
        [
          {
            number: 1,
            title: 'Issue one',
            state: 'open',
            body: 'Issue body',
            labels: [{ name: 'type:feat' }],
            user: { login: 'alice' },
            html_url: 'https://github.com/acme/archadia/issues/1',
          },
        ],
        { etag },
      )
    }
    return jsonResponse(
      [
        {
          number: 2,
          title: 'PR one',
          state: 'open',
          body: 'PR body',
          user: { login: 'bob' },
          head: { ref: 'feature/a' },
          base: { ref: 'main' },
          additions: 3,
          deletions: 1,
          changed_files: 1,
          html_url: 'https://github.com/acme/archadia/pull/2',
        },
      ],
      { etag },
    )
  })
  const githubSyncService = createGithubSyncService({
    cache: createGithubSyncCacheRepository(database.db),
    restClient: createGithubRestClient({
      fetch: fetchMock,
      now: () => new Date('2026-12-18T00:00:00.000Z'),
    }),
    findWorkspace: (id) => workspaceService.get(id),
    listWorkspaces: () => workspaceService.list(),
    now: () => new Date('2026-12-18T00:00:00.000Z'),
  })
  const setActiveWorkspace = vi.fn()
  const router = createMainRouter({
    getVersion: () => '1.2.0',
    appearanceSettings: createAppearanceSettingsRepository(database.db),
    workspaceService,
    authService: {
      getStatus: async () => unauthenticatedStatus,
      setPat: async () => unauthenticatedStatus,
      removePat: async () => unauthenticatedStatus,
      getAccessToken: async () => null,
    },
    githubSyncService,
    githubSyncScheduler: { setActiveWorkspace },
    pickFolder: async () => null,
  })

  return {
    router,
    fetchMock,
    setActiveWorkspace,
    close: () => database.close(),
  }
}

function connect<TClient = unknown>(router: AnyRouter) {
  const { port1: serverPort, port2: clientPort } = new MessageChannel()
  const handler = createMainRpcHandler(router)
  handler.upgrade(serverPort)
  serverPort.start()

  const link = new RPCLink({ port: clientPort })
  const client = createORPCClient(link) as unknown as TClient
  clientPort.start()

  return {
    client,
    close: () => {
      serverPort.close()
      clientPort.close()
    },
  }
}

describe('github RPC over MessagePort', () => {
  it('syncs a workspace, lists cached items, and returns open PR counts', async () => {
    const testRouter = setup()
    const connection = connect<AppRpcClient>(testRouter.router)

    try {
      await expect(connection.client.github.sync({ id: 'ws-1' })).resolves.toEqual({
        workspaceId: 'ws-1',
        status: 'synced',
        attemptedAt: '2026-12-18T00:00:00.000Z',
        lastSyncedAt: '2026-12-18T00:00:00.000Z',
      })

      await expect(connection.client.github.list({ id: 'ws-1' })).resolves.toMatchObject({
        workspaceId: 'ws-1',
        issues: [{ number: 1, title: 'Issue one', labels: ['type:feat'] }],
        pullRequests: [{ number: 2, title: 'PR one', headRef: 'feature/a' }],
        lastSyncedAt: '2026-12-18T00:00:00.000Z',
        lastSyncStatus: 'synced',
        offline: false,
        rateLimited: false,
      })

      await expect(connection.client.github.openPullRequestCounts()).resolves.toEqual([
        { workspaceId: 'ws-1', openPullRequestCount: 1 },
      ])

      await expect(connection.client.github.sync({ id: 'ws-1' })).resolves.toMatchObject({
        status: 'not-modified',
      })
      expect(testRouter.fetchMock).toHaveBeenCalledTimes(4)

      await expect(connection.client.github.setActiveWorkspace({ id: 'ws-1' })).resolves.toEqual({
        id: 'ws-1',
      })
      await expect(connection.client.github.setActiveWorkspace({ id: null })).resolves.toEqual({
        id: null,
      })
      expect(testRouter.setActiveWorkspace).toHaveBeenNthCalledWith(1, 'ws-1')
      expect(testRouter.setActiveWorkspace).toHaveBeenNthCalledWith(2, null)
    } finally {
      connection.close()
      testRouter.close()
    }
  })
})
