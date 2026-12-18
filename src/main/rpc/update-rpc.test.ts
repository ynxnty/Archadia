import { MessageChannel } from 'node:worker_threads'
import { createORPCClient } from '@orpc/client'
import { RPCLink } from '@orpc/client/message-port'
import type { AnyRouter } from '@orpc/server'
import type { AppRpcClient } from '@shared-contracts/rpc'
import { describe, expect, it, vi } from 'vitest'
import { createUpdateService } from '../app/update-check'
import { createInMemoryDatabase } from '../db/database'
import { createAppearanceSettingsRepository } from '../db/repositories/appearance-settings'
import { createWorkspaceRepository } from '../db/repositories/workspaces'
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

function createTestRouter(fetchImpl: typeof fetch) {
  const database = createInMemoryDatabase()
  const workspaceService = createWorkspaceService({
    repository: createWorkspaceRepository(database.db),
  })

  return {
    router: createMainRouter({
      getVersion: () => '1.2.0',
      appearanceSettings: createAppearanceSettingsRepository(database.db),
      workspaceService,
      authService: {
        getStatus: async () => unauthenticatedStatus,
        setPat: async () => unauthenticatedStatus,
        removePat: async () => unauthenticatedStatus,
        getAccessToken: async () => null,
      },
      updateService: createUpdateService({
        currentVersion: '1.2.0',
        fetch: fetchImpl,
        now: () => new Date('2026-12-18T00:00:00.000Z'),
      }),
      pickFolder: async () => null,
    }),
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

function releaseResponse(tagName: string): Response {
  return new Response(
    JSON.stringify({
      tag_name: tagName,
      html_url: `https://github.com/ynxnty/Archadia/releases/tag/${tagName}`,
    }),
    { status: 200, headers: { 'content-type': 'application/json' } },
  )
}

describe('update RPC over MessagePort', () => {
  it('returns an available update for a newer mocked GitHub release', async () => {
    const fetchMock = vi.fn<typeof fetch>(async () => releaseResponse('v1.3.0'))
    const testRouter = createTestRouter(fetchMock)
    const connection = connect<AppRpcClient>(testRouter.router)

    try {
      await expect(connection.client.app.updates.check()).resolves.toEqual({
        status: 'update-available',
        currentVersion: '1.2.0',
        latestVersion: '1.3.0',
        releaseUrl: 'https://github.com/ynxnty/Archadia/releases/tag/v1.3.0',
        checkedAt: '2026-12-18T00:00:00.000Z',
      })
    } finally {
      connection.close()
      testRouter.close()
    }
  })

  it('returns up to date when the mocked latest release matches the app version', async () => {
    const fetchMock = vi.fn<typeof fetch>(async () => releaseResponse('v1.2.0'))
    const testRouter = createTestRouter(fetchMock)
    const connection = connect<AppRpcClient>(testRouter.router)

    try {
      await expect(connection.client.app.updates.check()).resolves.toEqual({
        status: 'up-to-date',
        currentVersion: '1.2.0',
        latestVersion: '1.2.0',
        releaseUrl: 'https://github.com/ynxnty/Archadia/releases/tag/v1.2.0',
        checkedAt: '2026-12-18T00:00:00.000Z',
      })
      await expect(connection.client.app.updates.check({ force: true })).resolves.toMatchObject({
        status: 'up-to-date',
      })
      expect(fetchMock).toHaveBeenCalledTimes(2)
    } finally {
      connection.close()
      testRouter.close()
    }
  })
})
