import { MessageChannel } from 'node:worker_threads'
import { createORPCClient, isDefinedError, ORPCError } from '@orpc/client'
import { RPCLink } from '@orpc/client/message-port'
import type { PullRequestImpactResult } from '@shared-contracts/domain'
import type { AppRpcClient } from '@shared-contracts/rpc'
import { describe, expect, it } from 'vitest'
import { createInMemoryDatabase } from '../db/database'
import { createAppearanceSettingsRepository } from '../db/repositories/appearance-settings'
import { createWorkspaceRepository } from '../db/repositories/workspaces'
import { GithubWorkspaceNotFoundError } from '../github/errors'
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

const impactResult: PullRequestImpactResult = {
  workspaceId: 'workspace-1',
  pullNumber: 2,
  exceedsFileLimit: false,
  impactedComponents: [
    {
      componentId: 'renderer_fsd',
      fileCount: 1,
      additions: 15,
      deletions: 3,
      files: [
        {
          filename: 'src/renderer/app/index.tsx',
          previousFilename: null,
          status: 'modified',
          additions: 15,
          deletions: 3,
        },
      ],
    },
  ],
  unmappedFiles: [],
}

describe('pull request impact RPC over MessagePort', () => {
  it('returns impact and maps missing workspace errors', async () => {
    const database = createInMemoryDatabase()
    const workspaceService = createWorkspaceService({
      repository: createWorkspaceRepository(database.db),
    })
    const router = createMainRouter({
      getVersion: () => '1.2.0',
      appearanceSettings: createAppearanceSettingsRepository(database.db),
      workspaceService,
      impactService: {
        evaluatePullRequest: async (workspaceId) => {
          if (workspaceId === 'missing') {
            throw new GithubWorkspaceNotFoundError(workspaceId)
          }
          return { ...impactResult, workspaceId }
        },
      },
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
      await expect(client.impact.pullRequest({ id: 'workspace-1', number: 2 })).resolves.toEqual(
        impactResult,
      )

      const missing = await client.impact
        .pullRequest({ id: 'missing', number: 2 })
        .catch((caught: unknown) => caught)
      expect(missing).toBeInstanceOf(ORPCError)
      expect(isDefinedError(missing)).toBe(true)
      expect(missing).toMatchObject({
        code: 'WORKSPACE_NOT_FOUND',
        data: { workspaceId: 'missing' },
      })

      await expect(
        client.impact.pullRequest({ id: 'workspace-1', number: 0 }),
      ).rejects.toMatchObject({ code: 'BAD_REQUEST' })
    } finally {
      serverPort.close()
      clientPort.close()
      database.close()
    }
  })
})
