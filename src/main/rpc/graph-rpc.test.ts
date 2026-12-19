import { MessageChannel } from 'node:worker_threads'
import { createORPCClient, isDefinedError, ORPCError } from '@orpc/client'
import { RPCLink } from '@orpc/client/message-port'
import type { AelSpecView } from '@shared-contracts/domain'
import type { AppRpcClient } from '@shared-contracts/rpc'
import { describe, expect, it, vi } from 'vitest'
import { createInMemoryDatabase } from '../db/database'
import { createAppearanceSettingsRepository } from '../db/repositories/appearance-settings'
import { createGraphLayoutCacheRepository } from '../db/repositories/graph-layout-cache'
import { createNodePositionRepository } from '../db/repositories/node-positions'
import { createWorkspaceRepository } from '../db/repositories/workspaces'
import { WorkspaceNotFoundError } from '../workspace/errors'
import { createGraphLayoutService } from '../workspace/graph-layout-service'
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

const spec: AelSpecView = {
  workspaceId: 'workspace-1',
  status: 'ready',
  aelVersion: '0.3.0',
  supportedVersion: '0.3.0',
  errorCode: null,
  errorMessage: null,
  loadedAt: '2026-12-18T00:00:00.000Z',
  snapshot: {
    components: [
      {
        id: 'renderer_fsd',
        title: 'Renderer',
        statement: '',
        description: null,
        parent: null,
        external: false,
        runtime: null,
        visibility: null,
        forbids: [],
      },
      {
        id: 'orpc_bridge',
        title: 'Bridge',
        statement: '',
        description: null,
        parent: null,
        external: false,
        runtime: null,
        visibility: null,
        forbids: [],
      },
    ],
    bindings: [],
    uses: [
      {
        sourceComponentId: 'renderer_fsd',
        targetComponentId: 'orpc_bridge',
        purpose: null,
        via: [],
      },
    ],
    invariants: [],
    flows: [],
  },
}

describe('graph layout RPC over MessagePort', () => {
  it('returns architecture layout, validates mode, and maps missing workspace errors', async () => {
    const database = createInMemoryDatabase()
    const workspaceService = createWorkspaceService({
      repository: createWorkspaceRepository(database.db),
    })
    const computeLayout = vi.fn(async () => ({
      nodes: [{ componentId: 'renderer_fsd', x: 0, y: 0, width: 250, height: 124, parentId: null }],
      edges: [],
    }))
    const graphLayoutService = createGraphLayoutService({
      repository: createGraphLayoutCacheRepository(database.db),
      nodePositions: createNodePositionRepository(database.db),
      getSpec: async (workspaceId) => {
        if (!workspaceService.get(workspaceId)) {
          throw new WorkspaceNotFoundError(workspaceId)
        }
        return { ...spec, workspaceId }
      },
      computeLayout,
    })
    const router = createMainRouter({
      getVersion: () => '1.2.0',
      appearanceSettings: createAppearanceSettingsRepository(database.db),
      workspaceService,
      graphLayoutService,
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
      const result = await client.graph.layout({
        id: workspace.workspace.id,
        mode: 'architecture',
      })
      expect(result).toMatchObject({
        workspaceId: workspace.workspace.id,
        mode: 'architecture',
        nodes: [{ componentId: 'renderer_fsd', width: 250, height: 124 }],
      })
      expect(result.graphHash).toMatch(/^[a-f0-9]{64}$/)
      expect(computeLayout).toHaveBeenCalledTimes(1)

      await expect(
        client.graph.layout({ id: workspace.workspace.id, mode: 'bogus' as 'architecture' }),
      ).rejects.toMatchObject({ code: 'BAD_REQUEST' })

      const dragged = await client.graph.setNodePosition({
        id: workspace.workspace.id,
        mode: 'architecture',
        componentId: 'renderer_fsd',
        x: 640,
        y: 240,
      })
      expect(dragged.nodes[0]).toMatchObject({ componentId: 'renderer_fsd', x: 640, y: 240 })
      expect(
        (await client.graph.layout({ id: workspace.workspace.id, mode: 'architecture' })).nodes[0],
      ).toMatchObject({ x: 640, y: 240 })

      const reset = await client.graph.resetNodePositions({
        id: workspace.workspace.id,
        mode: 'architecture',
      })
      expect(reset.nodes[0]).toMatchObject({ x: 0, y: 0 })

      await expect(
        client.graph.layout({ id: workspace.workspace.id, mode: 'dataflow' }),
      ).resolves.toMatchObject({ mode: 'dataflow', hasFlow: false, nodes: [], edges: [] })

      const missing = await client.graph
        .layout({ id: 'missing', mode: 'architecture' })
        .catch((caught: unknown) => caught)
      expect(missing).toBeInstanceOf(ORPCError)
      expect(isDefinedError(missing)).toBe(true)
      expect(missing).toMatchObject({
        code: 'WORKSPACE_NOT_FOUND',
        data: { workspaceId: 'missing' },
      })

      await expect(
        client.graph.setNodePosition({
          id: 'missing',
          mode: 'architecture',
          componentId: 'renderer_fsd',
          x: 1,
          y: 2,
        }),
      ).rejects.toMatchObject({ code: 'WORKSPACE_NOT_FOUND' })
    } finally {
      serverPort.close()
      clientPort.close()
      database.close()
    }
  })
})
