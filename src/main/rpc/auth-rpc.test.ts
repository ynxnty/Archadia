import { MessageChannel } from 'node:worker_threads'
import { createORPCClient, ORPCError } from '@orpc/client'
import { RPCLink } from '@orpc/client/message-port'
import type { AnyRouter } from '@orpc/server'
import type { GithubAuthStatus } from '@shared-contracts/domain'
import type { AppRpcClient } from '@shared-contracts/rpc'
import { describe, expect, it, vi } from 'vitest'
import { createInMemoryDatabase } from '../db/database'
import { createAppearanceSettingsRepository } from '../db/repositories/appearance-settings'
import { createGithubCredentialRepository } from '../db/repositories/github-credentials'
import { createWorkspaceRepository } from '../db/repositories/workspaces'
import { type AuthService, createAuthService } from '../security/auth/service'
import type { GhCliProbe } from '../security/gh-cli/token'
import { createPatStore } from '../security/keychain/pat-store'
import type { SafeStorageAdapter } from '../security/keychain/safe-storage'
import { createWorkspaceService } from '../workspace/service'
import { createMainRpcHandler } from './handler'
import { createMainRouter } from './router'

const SECRET_PAT = 'github_pat_rpc_secret_13579'
const SECRET_GH_TOKEN = 'gho_rpc_gh_secret_24680'

function createFakeSafeStorage(available = true): SafeStorageAdapter {
  return {
    isEncryptionAvailable: () => available,
    encryptString: (plainText) =>
      Buffer.from(
        `vault:${Array.from(plainText, (character) =>
          String.fromCharCode(character.charCodeAt(0) ^ 0x5a),
        ).join('')}`,
        'utf8',
      ),
    decryptString: (encrypted) => {
      const value = encrypted.toString('utf8')
      if (!value.startsWith('vault:')) {
        throw new Error('Invalid ciphertext')
      }
      return Array.from(value.slice('vault:'.length), (character) =>
        String.fromCharCode(character.charCodeAt(0) ^ 0x5a),
      ).join('')
    },
  }
}

function createTestRouter(
  options: { available?: boolean; ghProbe?: GhCliProbe; authService?: AuthService } = {},
) {
  const database = createInMemoryDatabase()
  const workspaceService = createWorkspaceService({
    repository: createWorkspaceRepository(database.db),
  })
  const patStore = createPatStore({
    repository: createGithubCredentialRepository(database.db),
    safeStorage: createFakeSafeStorage(options.available ?? true),
  })
  const authService =
    options.authService ??
    createAuthService({
      patStore,
      probeGhCli: async () =>
        options.ghProbe ?? { available: false, authenticated: false, token: null },
    })

  return {
    router: createMainRouter({
      getVersion: () => '1.0.0',
      appearanceSettings: createAppearanceSettingsRepository(database.db),
      workspaceService,
      authService,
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

function describeErrorForLeakCheck(error: unknown): string {
  const parts: string[] = []
  if (error instanceof Error) {
    parts.push(error.name, error.message)
    try {
      parts.push(JSON.stringify(error, Object.getOwnPropertyNames(error)))
    } catch {
      parts.push(String(error))
    }
  } else {
    try {
      parts.push(JSON.stringify(error))
    } catch {
      parts.push(String(error))
    }
  }
  return parts.join(' ')
}

describe('auth RPC over MessagePort', () => {
  it('reports status and registers/removes a PAT without returning the token', async () => {
    const testRouter = createTestRouter({
      ghProbe: { available: true, authenticated: true, token: SECRET_GH_TOKEN },
    })
    const connection = connect<AppRpcClient>(testRouter.router)

    try {
      await expect(connection.client.auth.status()).resolves.toEqual({
        authenticated: true,
        method: 'gh-cli',
        keyringAvailable: true,
        pat: { configured: false, storage: null },
        ghCli: { available: true, authenticated: true },
      })

      const afterSet = await connection.client.auth.setPat({ token: SECRET_PAT })
      expect(afterSet).toEqual({
        authenticated: true,
        method: 'pat',
        keyringAvailable: true,
        pat: { configured: true, storage: 'keychain' },
        ghCli: { available: true, authenticated: true },
      })
      expect(JSON.stringify(afterSet)).not.toContain(SECRET_PAT)
      expect(JSON.stringify(afterSet)).not.toContain(SECRET_GH_TOKEN)
      expect(afterSet).not.toHaveProperty('token')

      const status = await connection.client.auth.status()
      expect(status.method).toBe('pat')
      expect(JSON.stringify(status)).not.toContain(SECRET_PAT)
      expect(JSON.stringify(status)).not.toContain(SECRET_GH_TOKEN)

      const afterRemove = await connection.client.auth.removePat()
      expect(afterRemove).toEqual({
        authenticated: true,
        method: 'gh-cli',
        keyringAvailable: true,
        pat: { configured: false, storage: null },
        ghCli: { available: true, authenticated: true },
      })
      expect(JSON.stringify(afterRemove)).not.toContain(SECRET_PAT)
      expect(JSON.stringify(afterRemove)).not.toContain(SECRET_GH_TOKEN)
    } finally {
      connection.close()
      testRouter.close()
    }
  })

  it('reports memory fallback status when the keyring is unavailable', async () => {
    const testRouter = createTestRouter({ available: false })
    const connection = connect<AppRpcClient>(testRouter.router)

    try {
      const status = await connection.client.auth.setPat({ token: SECRET_PAT })
      expect(status).toEqual({
        authenticated: true,
        method: 'pat',
        keyringAvailable: false,
        pat: { configured: true, storage: 'memory' },
        ghCli: { available: false, authenticated: false },
      })
      expect(JSON.stringify(status)).not.toContain(SECRET_PAT)

      const removed = await connection.client.auth.removePat()
      expect(removed).toEqual({
        authenticated: false,
        method: 'unauthenticated',
        keyringAvailable: false,
        pat: { configured: false, storage: null },
        ghCli: { available: false, authenticated: false },
      })
    } finally {
      connection.close()
      testRouter.close()
    }
  })

  it('rejects invalid PATs with a typed error that never echoes or logs the token', async () => {
    const testRouter = createTestRouter()
    const connection = connect<AppRpcClient>(testRouter.router)
    const spies = [
      vi.spyOn(console, 'log').mockImplementation(() => {}),
      vi.spyOn(console, 'info').mockImplementation(() => {}),
      vi.spyOn(console, 'warn').mockImplementation(() => {}),
      vi.spyOn(console, 'error').mockImplementation(() => {}),
      vi.spyOn(console, 'debug').mockImplementation(() => {}),
    ]

    try {
      const invalidToken = 'ghp_invalid secret token'
      const error = await connection.client.auth
        .setPat({ token: invalidToken })
        .catch((caught: unknown) => caught)

      expect(error).toBeInstanceOf(ORPCError)
      expect(error).toMatchObject({
        code: 'BAD_REQUEST',
        message: 'Input validation failed',
      })
      expect(describeErrorForLeakCheck(error)).not.toContain(invalidToken)
      for (const spy of spies) {
        for (const call of spy.mock.calls) {
          expect(call.map((value) => describeErrorForLeakCheck(value)).join(' ')).not.toContain(
            invalidToken,
          )
        }
      }
    } finally {
      for (const spy of spies) {
        spy.mockRestore()
      }
      connection.close()
      testRouter.close()
    }
  })

  it('keeps tokens out of logs during successful auth RPC calls', async () => {
    const testRouter = createTestRouter({
      ghProbe: { available: true, authenticated: true, token: SECRET_GH_TOKEN },
    })
    const connection = connect<AppRpcClient>(testRouter.router)
    const spies = [
      vi.spyOn(console, 'log').mockImplementation(() => {}),
      vi.spyOn(console, 'info').mockImplementation(() => {}),
      vi.spyOn(console, 'warn').mockImplementation(() => {}),
      vi.spyOn(console, 'error').mockImplementation(() => {}),
      vi.spyOn(console, 'debug').mockImplementation(() => {}),
    ]

    try {
      await connection.client.auth.status()
      await connection.client.auth.setPat({ token: SECRET_PAT })
      await connection.client.auth.status()
      await connection.client.auth.removePat()
      await connection.client.auth.status()

      for (const spy of spies) {
        for (const call of spy.mock.calls) {
          const serialized = call.map((value) => describeErrorForLeakCheck(value)).join(' ')
          expect(serialized).not.toContain(SECRET_PAT)
          expect(serialized).not.toContain(SECRET_GH_TOKEN)
        }
      }
    } finally {
      for (const spy of spies) {
        spy.mockRestore()
      }
      connection.close()
      testRouter.close()
    }
  })

  it('rejects an auth status that contains an unexpected token field', async () => {
    const statusWithToken = {
      authenticated: true,
      method: 'pat',
      keyringAvailable: true,
      pat: { configured: true, storage: 'keychain' },
      ghCli: { available: false, authenticated: false },
      token: SECRET_PAT,
    } as unknown as GithubAuthStatus
    const fakeAuthService: AuthService = {
      getStatus: async () => statusWithToken,
      setPat: async () => statusWithToken,
      removePat: async () => statusWithToken,
      getAccessToken: async () => null,
    }
    const testRouter = createTestRouter({ authService: fakeAuthService })
    const connection = connect<AppRpcClient>(testRouter.router)
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    try {
      const error = await connection.client.auth.status().catch((caught: unknown) => caught)

      expect(error).toBeInstanceOf(ORPCError)
      expect(error).toMatchObject({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Output validation failed',
      })
      expect(describeErrorForLeakCheck(error)).not.toContain(SECRET_PAT)
      for (const call of errorSpy.mock.calls) {
        expect(call.map((value) => describeErrorForLeakCheck(value)).join(' ')).not.toContain(
          SECRET_PAT,
        )
      }
    } finally {
      errorSpy.mockRestore()
      connection.close()
      testRouter.close()
    }
  })
})
