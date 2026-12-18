import { MessageChannel } from 'node:worker_threads'
import { createORPCClient, isDefinedError, ORPCError } from '@orpc/client'
import { RPCLink } from '@orpc/client/message-port'
import type { AelSpecLoadResult } from '@shared-contracts/domain'
import type { AppRpcClient } from '@shared-contracts/rpc'
import { describe, expect, it, vi } from 'vitest'
import { createInMemoryDatabase } from '../db/database'
import { createAelSpecRepository } from '../db/repositories/ael-spec'
import { createAppearanceSettingsRepository } from '../db/repositories/appearance-settings'
import { createWorkspaceRepository } from '../db/repositories/workspaces'
import { createAelSpecService } from '../workspace/ael-spec-service'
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

const readyResult: AelSpecLoadResult = {
  status: 'ready',
  aelVersion: '0.3.0',
  supportedVersion: '0.3.0',
  errorCode: null,
  errorMessage: null,
  snapshot: {
    components: [
      {
        id: 'renderer_fsd',
        title: 'Renderer FSD',
        statement: 'Presents the cockpit.',
        description: null,
        parent: null,
        external: false,
        runtime: 'electron_renderer',
        visibility: 'public',
        forbids: [],
      },
    ],
    bindings: [
      { componentId: 'renderer_fsd', owns: ['src/renderer/**'], packages: [], ownPurposes: {} },
    ],
    uses: [],
    invariants: [],
    flows: [],
  },
}

function createTestRouter() {
  const database = createInMemoryDatabase()
  const workspaceService = createWorkspaceService({
    repository: createWorkspaceRepository(database.db),
  })
  const loadSpec = vi.fn(async () => readyResult)
  const aelSpecService = createAelSpecService({
    repository: createAelSpecRepository(database.db),
    findWorkspace: (id) => workspaceService.get(id),
    loadSpec,
  })

  return {
    router: createMainRouter({
      getVersion: () => '1.2.0',
      appearanceSettings: createAppearanceSettingsRepository(database.db),
      workspaceService,
      aelSpecService,
      authService: {
        getStatus: async () => unauthenticatedStatus,
        setPat: async () => unauthenticatedStatus,
        removePat: async () => unauthenticatedStatus,
        getAccessToken: async () => null,
      },
      aelVersion: async () => '0.3.0',
      pickFolder: async () => null,
    }),
    loadSpec,
    close: () => database.close(),
  }
}

function connect(client: AppRpcClient) {
  return { client }
}

describe('AEL spec RPC over MessagePort', () => {
  it('returns and refreshes a persisted snapshot through the app contract', async () => {
    const testRouter = createTestRouter()
    const { port1: serverPort, port2: clientPort } = new MessageChannel()
    const handler = createMainRpcHandler(testRouter.router)
    handler.upgrade(serverPort)
    serverPort.start()
    const link = new RPCLink({ port: clientPort })
    const client = connect(createORPCClient<AppRpcClient>(link)).client
    clientPort.start()

    try {
      const workspace = await client.workspace.register({ path: process.cwd() })
      const spec = await client.ael.spec({ id: workspace.workspace.id })
      expect(spec).toMatchObject({
        workspaceId: workspace.workspace.id,
        status: 'ready',
        aelVersion: '0.3.0',
        snapshot: readyResult.snapshot,
      })
      expect(testRouter.loadSpec).toHaveBeenCalledTimes(1)

      const refreshed = await client.ael.refresh({ id: workspace.workspace.id })
      expect(refreshed.status).toBe('ready')
      expect(testRouter.loadSpec).toHaveBeenCalledTimes(2)

      const missing = await client.ael.spec({ id: 'missing' }).catch((caught: unknown) => caught)
      expect(missing).toBeInstanceOf(ORPCError)
      expect(isDefinedError(missing)).toBe(true)
      expect(missing).toMatchObject({
        code: 'WORKSPACE_NOT_FOUND',
        data: { workspaceId: 'missing' },
      })

      await expect(client.ael.spec({ id: '' })).rejects.toMatchObject({ code: 'BAD_REQUEST' })
    } finally {
      serverPort.close()
      clientPort.close()
      testRouter.close()
    }
  })
})
