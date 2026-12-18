import { MessageChannel } from 'node:worker_threads'
import { createORPCClient, isDefinedError, ORPCError } from '@orpc/client'
import { RPCLink } from '@orpc/client/message-port'
import type { AppRpcClient } from '@shared-contracts/rpc'
import { describe, expect, it, vi } from 'vitest'
import { createExternalLinkOpener } from '../app/external-links'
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

describe('external URL RPC over MessagePort', () => {
  it('opens allowed github.com URLs and rejects disallowed URLs with a typed error', async () => {
    const database = createInMemoryDatabase()
    const openExternal = vi.fn(async () => undefined)
    const router = createMainRouter({
      getVersion: () => '1.0.0',
      appearanceSettings: createAppearanceSettingsRepository(database.db),
      workspaceService: createWorkspaceService({
        repository: createWorkspaceRepository(database.db),
      }),
      authService: {
        getStatus: async () => unauthenticatedStatus,
        setPat: async () => unauthenticatedStatus,
        removePat: async () => unauthenticatedStatus,
        getAccessToken: async () => null,
      },
      externalLinkOpener: createExternalLinkOpener({ openExternal }),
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
        client.external.openUrl({ url: 'https://github.com/ynxnty/Archadia/pull/91' }),
      ).resolves.toEqual({
        url: 'https://github.com/ynxnty/Archadia/pull/91',
        opened: true,
      })
      expect(openExternal).toHaveBeenCalledTimes(1)

      const rejected = await client.external
        .openUrl({ url: 'https://example.com/phishing' })
        .catch((caught: unknown) => caught)
      expect(rejected).toBeInstanceOf(ORPCError)
      expect(isDefinedError(rejected)).toBe(true)
      expect(rejected).toMatchObject({
        code: 'DISALLOWED_EXTERNAL_URL',
        data: { reason: 'not-github-com' },
      })
      expect(openExternal).toHaveBeenCalledTimes(1)
    } finally {
      serverPort.close()
      clientPort.close()
      database.close()
    }
  })
})
