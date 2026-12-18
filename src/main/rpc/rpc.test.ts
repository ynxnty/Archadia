import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, realpathSync, rmSync } from 'node:fs'
import net from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { MessageChannel } from 'node:worker_threads'
import { createORPCClient, isDefinedError, ORPCError } from '@orpc/client'
import { RPCLink } from '@orpc/client/message-port'
import { type ContractRouterClient, oc } from '@orpc/contract'
import { type AnyRouter, implement } from '@orpc/server'
import type { AppRpcClient } from '@shared-contracts/rpc'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import { createInMemoryDatabase } from '../db/database'
import { createAppearanceSettingsRepository } from '../db/repositories/appearance-settings'
import { createWorkspaceRepository } from '../db/repositories/workspaces'
import { createWorkspaceService } from '../workspace/service'
import { createMainRpcHandler } from './handler'
import { createMainRouter } from './router'

const tempDirectories: string[] = []

afterEach(() => {
  for (const directory of tempDirectories.splice(0)) {
    rmSync(directory, { recursive: true, force: true })
  }
})

function createGitRepository(origin?: string): string {
  const directory = mkdtempSync(join(tmpdir(), 'archadia-rpc-workspace-'))
  tempDirectories.push(directory)
  execFileSync('git', ['init', '-q', directory])
  if (origin) {
    execFileSync('git', ['-C', directory, 'remote', 'add', 'origin', origin])
  }
  return realpathSync(directory)
}

function createTestRouter(
  getVersion: () => string,
  pickFolder: () => Promise<string | null> = async () => null,
) {
  const database = createInMemoryDatabase()
  const workspaceService = createWorkspaceService({
    repository: createWorkspaceRepository(database.db),
  })
  const unauthenticatedStatus = {
    authenticated: false,
    method: 'unauthenticated' as const,
    keyringAvailable: true,
    pat: { configured: false, storage: null },
    ghCli: { available: false, authenticated: false },
  }

  return {
    router: createMainRouter({
      getVersion,
      appearanceSettings: createAppearanceSettingsRepository(database.db),
      workspaceService,
      authService: {
        getStatus: async () => unauthenticatedStatus,
        setPat: async () => unauthenticatedStatus,
        removePat: async () => unauthenticatedStatus,
        getAccessToken: async () => null,
      },
      updateService: {
        check: async () => ({
          status: 'up-to-date',
          currentVersion: getVersion(),
          latestVersion: getVersion(),
          releaseUrl: 'https://github.com/ynxnty/Archadia/releases/latest',
          checkedAt: '2026-01-01T00:00:00.000Z',
        }),
      },
      pickFolder,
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

describe('app RPC over MessagePort', () => {
  it('calls app.version and returns the injected version', async () => {
    const testRouter = createTestRouter(() => '9.9.9')
    const connection = connect<AppRpcClient>(testRouter.router)

    try {
      await expect(connection.client.app.version()).resolves.toBe('9.9.9')
      await expect(connection.client.app.version({})).resolves.toBe('9.9.9')
    } finally {
      connection.close()
      testRouter.close()
    }
  })

  it('persists appearance settings through app.appearance procedures', async () => {
    const testRouter = createTestRouter(() => '1.0.0')
    const connection = connect<AppRpcClient>(testRouter.router)

    try {
      await expect(connection.client.app.appearance.get()).resolves.toEqual({
        theme: 'light',
        motionEnabled: true,
      })

      await expect(
        connection.client.app.appearance.set({ theme: 'dark', motionEnabled: false }),
      ).resolves.toEqual({
        theme: 'dark',
        motionEnabled: false,
      })

      await expect(connection.client.app.appearance.get()).resolves.toEqual({
        theme: 'dark',
        motionEnabled: false,
      })
    } finally {
      connection.close()
      testRouter.close()
    }
  })

  it('rejects invalid appearance settings with a typed BAD_REQUEST error', async () => {
    const testRouter = createTestRouter(() => '1.0.0')
    const connection = connect<AppRpcClient>(testRouter.router)

    try {
      const error = await connection.client.app.appearance
        .set({ theme: 'sepia', motionEnabled: true } as never)
        .catch((caught: unknown) => caught)

      expect(error).toBeInstanceOf(ORPCError)
      expect(error).toMatchObject({ code: 'BAD_REQUEST', message: 'Input validation failed' })
    } finally {
      connection.close()
      testRouter.close()
    }
  })

  it('rejects invalid input with a typed BAD_REQUEST error from Zod', async () => {
    const testRouter = createTestRouter(() => '1.0.0')
    const connection = connect<AppRpcClient>(testRouter.router)

    try {
      const error = await connection.client.app
        .version({ unexpected: 'value' } as never)
        .catch((caught: unknown) => caught)

      expect(error).toBeInstanceOf(ORPCError)
      expect(error).toMatchObject({ code: 'BAD_REQUEST', message: 'Input validation failed' })
      const issues = (error as ORPCError<string, { issues?: unknown[] }>).data?.issues
      expect(Array.isArray(issues)).toBe(true)
      expect(issues?.length ?? 0).toBeGreaterThan(0)
    } finally {
      connection.close()
      testRouter.close()
    }
  })

  it('rejects invalid output with Zod before returning it to the renderer', async () => {
    const testRouter = createTestRouter(() => '')
    const connection = connect<AppRpcClient>(testRouter.router)

    try {
      await expect(connection.client.app.version()).rejects.toMatchObject({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Output validation failed',
      })
    } finally {
      connection.close()
      testRouter.close()
    }
  })

  it('removes OS paths from typed errors before they reach the renderer', async () => {
    const contract = {
      boom: oc
        .errors({
          WORKER_UNAVAILABLE: {
            data: z.object({ reason: z.string() }),
          },
        })
        .output(z.string()),
    }
    const os = implement(contract)
    const router = os.router({
      boom: os.boom.handler(({ errors }) => {
        throw errors.WORKER_UNAVAILABLE({
          message: 'Cannot read /Users/alice/project/secret.txt',
          data: { reason: 'Failed at C:\\Users\\alice\\project\\file.ts' },
        })
      }),
    })
    const connection = connect<ContractRouterClient<typeof contract>>(router)

    try {
      const error = await connection.client.boom().catch((caught: unknown) => caught)

      expect(error).toBeInstanceOf(ORPCError)
      expect(isDefinedError(error)).toBe(true)
      expect(error).toMatchObject({ code: 'WORKER_UNAVAILABLE' })
      expect((error as Error).message).not.toContain('alice')
      expect((error as Error).message).not.toContain('/Users')
      expect((error as Error).message).toContain('[redacted-path]')
      const data = (error as ORPCError<string, { reason: string }>).data
      expect(data.reason).not.toContain('C:\\Users')
      expect(data.reason).toContain('[redacted-path]')
    } finally {
      connection.close()
    }
  })

  it('registers, lists, and removes workspaces through workspace procedures', async () => {
    const root = createGitRepository('https://github.com/acme/archadia.git')
    const subdirectory = join(root, 'packages', 'core')
    mkdirSync(subdirectory, { recursive: true })
    const testRouter = createTestRouter(() => '1.0.0')
    const connection = connect<AppRpcClient>(testRouter.router)

    try {
      const registered = await connection.client.workspace.register({ path: subdirectory })
      expect(registered).toMatchObject({
        normalized: true,
        alreadyRegistered: false,
        workspace: {
          localPath: root,
          name: 'archadia',
          owner: 'acme',
          issueIntegrationEnabled: true,
        },
      })

      const duplicate = await connection.client.workspace.register({ path: root })
      expect(duplicate).toMatchObject({
        normalized: false,
        alreadyRegistered: true,
        workspace: { id: registered.workspace.id },
      })

      await expect(connection.client.workspace.list()).resolves.toEqual([duplicate.workspace])

      await expect(
        connection.client.workspace.remove({ id: registered.workspace.id }),
      ).resolves.toEqual({ removed: true })
      await expect(connection.client.workspace.list()).resolves.toEqual([])
      await expect(
        connection.client.workspace.remove({ id: registered.workspace.id }),
      ).resolves.toEqual({ removed: false })
    } finally {
      connection.close()
      testRouter.close()
    }
  })

  it('returns a typed NOT_A_GIT_REPOSITORY error for non-repository directories', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'archadia-rpc-not-git-'))
    tempDirectories.push(directory)
    const testRouter = createTestRouter(() => '1.0.0')
    const connection = connect<AppRpcClient>(testRouter.router)

    try {
      const error = await connection.client.workspace
        .register({ path: directory })
        .catch((caught: unknown) => caught)

      expect(error).toBeInstanceOf(ORPCError)
      expect(isDefinedError(error)).toBe(true)
      expect(error).toMatchObject({
        code: 'NOT_A_GIT_REPOSITORY',
        data: { reason: 'not-a-git-repository' },
      })
      expect((error as Error).message).not.toContain(directory)
    } finally {
      connection.close()
      testRouter.close()
    }
  })

  it('validates workspace input at the procedure boundary', async () => {
    const testRouter = createTestRouter(() => '1.0.0')
    const connection = connect<AppRpcClient>(testRouter.router)

    try {
      await expect(connection.client.workspace.register({ path: '   ' })).rejects.toMatchObject({
        code: 'BAD_REQUEST',
        message: 'Input validation failed',
      })
      await expect(connection.client.workspace.remove({ id: '' })).rejects.toMatchObject({
        code: 'BAD_REQUEST',
        message: 'Input validation failed',
      })
    } finally {
      connection.close()
      testRouter.close()
    }
  })

  it('returns the selected folder from dialog.pickFolder', async () => {
    const testRouter = createTestRouter(
      () => '1.0.0',
      async () => '/Users/alice/dev/archadia',
    )
    const connection = connect<AppRpcClient>(testRouter.router)

    try {
      await expect(connection.client.dialog.pickFolder()).resolves.toEqual({
        path: '/Users/alice/dev/archadia',
      })
    } finally {
      connection.close()
      testRouter.close()
    }
  })

  it('returns null from dialog.pickFolder when the dialog is canceled', async () => {
    const testRouter = createTestRouter(
      () => '1.0.0',
      async () => null,
    )
    const connection = connect<AppRpcClient>(testRouter.router)

    try {
      await expect(connection.client.dialog.pickFolder()).resolves.toEqual({ path: null })
    } finally {
      connection.close()
      testRouter.close()
    }
  })

  it('hides unexpected error messages and never opens a local TCP port', async () => {
    const plain = implement({
      fail: oc.output(z.string()),
    })
    const router = plain.router({
      fail: plain.fail.handler(() => {
        throw new Error('ENOENT: /Users/alice/project/missing.txt')
      }),
    })
    const listenSpy = vi.spyOn(net.Server.prototype, 'listen')
    const connection = connect<{ fail: () => Promise<string> }>(router)

    try {
      const error = await connection.client.fail().catch((caught: unknown) => caught)

      expect(error).toBeInstanceOf(ORPCError)
      expect(error).toMatchObject({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Internal server error',
      })
      expect((error as Error).message).not.toContain('alice')
      expect(listenSpy).not.toHaveBeenCalled()
    } finally {
      listenSpy.mockRestore()
      connection.close()
    }
  })
})
