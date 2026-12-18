import { MessageChannel } from 'node:worker_threads'
import { createORPCClient } from '@orpc/client'
import { RPCLink } from '@orpc/client/message-port'
import type { AnyRouter } from '@orpc/server'
import type { AppRpcClient } from '@shared-contracts/rpc'
import { describe, expect, it } from 'vitest'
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

function createTestRouter(aelVersion: () => Promise<string>) {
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
      aelVersion,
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

describe('AEL RPC over MessagePort', () => {
  it('exposes the bundled AEL version through app.ael.version', async () => {
    const testRouter = createTestRouter(async () => '0.3.0')
    const connection = connect<AppRpcClient>(testRouter.router)

    try {
      await expect(connection.client.ael.version()).resolves.toBe('0.3.0')
    } finally {
      connection.close()
      testRouter.close()
    }
  })

  it('rejects invalid AEL versions at the output boundary', async () => {
    const testRouter = createTestRouter(async () => 'ael 0.3.0')
    const connection = connect<AppRpcClient>(testRouter.router)

    try {
      await expect(connection.client.ael.version()).rejects.toMatchObject({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Output validation failed',
      })
    } finally {
      connection.close()
      testRouter.close()
    }
  })
})
