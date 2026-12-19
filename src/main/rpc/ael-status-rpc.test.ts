import { MessageChannel } from 'node:worker_threads'
import { createORPCClient, isDefinedError, ORPCError } from '@orpc/client'
import { RPCLink } from '@orpc/client/message-port'
import type { AelStatusCheckResult } from '@shared-contracts/domain'
import type { AppRpcClient } from '@shared-contracts/rpc'
import { describe, expect, it } from 'vitest'
import { createInMemoryDatabase } from '../db/database'
import { createAelStatusRepository } from '../db/repositories/ael-status'
import { createAppearanceSettingsRepository } from '../db/repositories/appearance-settings'
import { createWorkspaceRepository } from '../db/repositories/workspaces'
import { createAelStatusService } from '../workspace/ael-status-service'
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

describe('AEL status RPC over MessagePort', () => {
  it('returns the workspace AEL status and typed not found errors', async () => {
    const database = createInMemoryDatabase()
    const workspaceService = createWorkspaceService({
      repository: createWorkspaceRepository(database.db),
    })
    const checkResult: AelStatusCheckResult = {
      status: 'violations',
      violationCount: 2,
      aelVersion: '0.3.0',
      supportedVersion: '0.3.0',
      errorCode: null,
      errorMessage: null,
    }
    const aelStatusService = createAelStatusService({
      repository: createAelStatusRepository(database.db),
      findWorkspace: (id) => workspaceService.get(id),
      checkStatus: async () => checkResult,
    })
    const router = createMainRouter({
      getVersion: () => '1.2.0',
      appearanceSettings: createAppearanceSettingsRepository(database.db),
      workspaceService,
      aelStatusService,
      authService: {
        getStatus: async () => unauthenticatedStatus,
        setPat: async () => unauthenticatedStatus,
        removePat: async () => unauthenticatedStatus,
        getAccessToken: async () => null,
      },
      pickFolder: async () => null,
    })
    const { port1: serverPort, port2: clientPort } = new MessageChannel()
    const handler = createMainRpcHandler(router)
    handler.upgrade(serverPort)
    serverPort.start()
    const link = new RPCLink({ port: clientPort })
    const client = createORPCClient<AppRpcClient>(link)
    clientPort.start()

    try {
      const workspace = await client.workspace.register({ path: process.cwd() })
      await expect(client.ael.status({ id: workspace.workspace.id })).resolves.toMatchObject({
        workspaceId: workspace.workspace.id,
        status: 'violations',
        violationCount: 2,
      })

      const missing = await client.ael.status({ id: 'missing' }).catch((caught: unknown) => caught)
      expect(missing).toBeInstanceOf(ORPCError)
      expect(isDefinedError(missing)).toBe(true)
      expect(missing).toMatchObject({
        code: 'WORKSPACE_NOT_FOUND',
        data: { workspaceId: 'missing' },
      })
    } finally {
      serverPort.close()
      clientPort.close()
      database.close()
    }
  })
})
