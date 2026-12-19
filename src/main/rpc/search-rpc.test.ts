import { MessageChannel } from 'node:worker_threads'
import { createORPCClient, isDefinedError, ORPCError } from '@orpc/client'
import { RPCLink } from '@orpc/client/message-port'
import type { AppRpcClient } from '@shared-contracts/rpc'
import { describe, expect, it } from 'vitest'
import { createInMemoryDatabase } from '../db/database'
import { createAppearanceSettingsRepository } from '../db/repositories/appearance-settings'
import { createSearchRepository } from '../db/repositories/search'
import { createWorkspaceRepository } from '../db/repositories/workspaces'
import { createSearchService } from '../workspace/search-service'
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

describe('search RPC over MessagePort', () => {
  it('queries indexed items and maps workspace errors', async () => {
    const database = createInMemoryDatabase()
    const workspaceService = createWorkspaceService({
      repository: createWorkspaceRepository(database.db),
    })
    const workspace = await workspaceService.register(process.cwd())
    const repository = createSearchRepository(database.db)
    repository.indexAdrs(workspace.workspace.id, [
      {
        id: 'ADR-0001',
        title: 'Cockpit search',
        subtitle: 'docs/adr/0001-search.md',
        body: 'Full text search works offline.',
      },
    ])
    const searchService = createSearchService({
      repository,
      findWorkspace: (id) => workspaceService.get(id),
    })
    const router = createMainRouter({
      getVersion: () => '1.2.0',
      appearanceSettings: createAppearanceSettingsRepository(database.db),
      workspaceService,
      searchService,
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
      await expect(
        client.search.query({ id: workspace.workspace.id, query: 'offline' }),
      ).resolves.toMatchObject({
        workspaceId: workspace.workspace.id,
        query: 'offline',
        results: [expect.objectContaining({ kind: 'adr', id: 'ADR-0001' })],
      })

      const missing = await client.search
        .query({ id: 'missing', query: 'offline' })
        .catch((caught: unknown) => caught)
      expect(missing).toBeInstanceOf(ORPCError)
      expect(isDefinedError(missing)).toBe(true)
      expect(missing).toMatchObject({
        code: 'WORKSPACE_NOT_FOUND',
        data: { workspaceId: 'missing' },
      })

      await expect(
        client.search.query({ id: workspace.workspace.id, query: 'x', limit: 0 }),
      ).rejects.toMatchObject({ code: 'BAD_REQUEST' })
    } finally {
      serverPort.close()
      clientPort.close()
      database.close()
    }
  })
})
