import { describe, expect, it, vi } from 'vitest'
import { createInMemoryDatabase } from '../../db/database'
import { createGithubCredentialRepository } from '../../db/repositories/github-credentials'
import { appMetadata } from '../../db/schema'
import type { GhCliProbe } from '../gh-cli/token'
import { createPatStore, type PatStore } from '../keychain/pat-store'
import type { SafeStorageAdapter } from '../keychain/safe-storage'
import { createAuthService } from './service'

const SECRET_PAT = 'github_pat_service_secret_12345'
const SECRET_GH_TOKEN = 'gho_gh_cli_secret_67890'

function createFakeSafeStorage(available: boolean): SafeStorageAdapter {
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

function setup(available = true) {
  const connection = createInMemoryDatabase()
  const repository = createGithubCredentialRepository(connection.db)
  const patStore: PatStore = createPatStore({
    repository,
    safeStorage: createFakeSafeStorage(available),
  })
  let ghState: GhCliProbe = { available: false, authenticated: false, token: null }
  const probeGhCli = vi.fn(async () => ghState)
  const service = createAuthService({ patStore, probeGhCli })

  return {
    connection,
    repository,
    patStore,
    service,
    probeGhCli,
    setGhState: (state: GhCliProbe) => {
      ghState = state
    },
  }
}

describe('GitHub auth service', () => {
  it('prefers a registered PAT over gh CLI and never returns the token in status', async () => {
    const context = setup()
    try {
      context.setGhState({
        available: true,
        authenticated: true,
        token: SECRET_GH_TOKEN,
      })

      const status = await context.service.setPat(SECRET_PAT)

      expect(status).toEqual({
        authenticated: true,
        method: 'pat',
        keyringAvailable: true,
        pat: { configured: true, storage: 'keychain' },
        ghCli: { available: true, authenticated: true },
      })
      expect(JSON.stringify(status)).not.toContain(SECRET_PAT)
      expect(JSON.stringify(status)).not.toContain(SECRET_GH_TOKEN)

      context.probeGhCli.mockClear()
      await expect(context.service.getAccessToken()).resolves.toEqual({
        method: 'pat',
        token: SECRET_PAT,
      })
      expect(context.probeGhCli).not.toHaveBeenCalled()
    } finally {
      context.connection.close()
    }
  })

  it('uses gh CLI when no PAT is registered and never saves the gh token', async () => {
    const context = setup()
    try {
      context.setGhState({
        available: true,
        authenticated: true,
        token: SECRET_GH_TOKEN,
      })

      await expect(context.service.getAccessToken()).resolves.toEqual({
        method: 'gh-cli',
        token: SECRET_GH_TOKEN,
      })

      const status = await context.service.getStatus()
      expect(status).toEqual({
        authenticated: true,
        method: 'gh-cli',
        keyringAvailable: true,
        pat: { configured: false, storage: null },
        ghCli: { available: true, authenticated: true },
      })
      expect(JSON.stringify(status)).not.toContain(SECRET_GH_TOKEN)
      expect(context.connection.db.select().from(appMetadata).all()).toEqual([])
      expect(context.repository.readEncryptedPat()).toBeNull()
    } finally {
      context.connection.close()
    }
  })

  it('reports unauthenticated when neither PAT nor gh CLI is available', async () => {
    const missing = setup()
    try {
      await expect(missing.service.getStatus()).resolves.toEqual({
        authenticated: false,
        method: 'unauthenticated',
        keyringAvailable: true,
        pat: { configured: false, storage: null },
        ghCli: { available: false, authenticated: false },
      })
      await expect(missing.service.getAccessToken()).resolves.toBeNull()

      missing.setGhState({ available: true, authenticated: false, token: null })
      await expect(missing.service.getStatus()).resolves.toEqual({
        authenticated: false,
        method: 'unauthenticated',
        keyringAvailable: true,
        pat: { configured: false, storage: null },
        ghCli: { available: true, authenticated: false },
      })
      await expect(missing.service.getAccessToken()).resolves.toBeNull()
    } finally {
      missing.connection.close()
    }
  })

  it('falls back to gh CLI after removing the PAT', async () => {
    const context = setup()
    try {
      context.setGhState({
        available: true,
        authenticated: true,
        token: SECRET_GH_TOKEN,
      })
      await context.service.setPat(SECRET_PAT)

      const status = await context.service.removePat()

      expect(status).toEqual({
        authenticated: true,
        method: 'gh-cli',
        keyringAvailable: true,
        pat: { configured: false, storage: null },
        ghCli: { available: true, authenticated: true },
      })
      await expect(context.service.getAccessToken()).resolves.toEqual({
        method: 'gh-cli',
        token: SECRET_GH_TOKEN,
      })
    } finally {
      context.connection.close()
    }
  })

  it('keeps the PAT in memory only when the keyring is unavailable', async () => {
    const context = setup(false)
    try {
      const status = await context.service.setPat(SECRET_PAT)

      expect(status).toEqual({
        authenticated: true,
        method: 'pat',
        keyringAvailable: false,
        pat: { configured: true, storage: 'memory' },
        ghCli: { available: false, authenticated: false },
      })
      expect(context.repository.readEncryptedPat()).toBeNull()
      expect(context.connection.db.select().from(appMetadata).all()).toEqual([])
      await expect(context.service.getAccessToken()).resolves.toEqual({
        method: 'pat',
        token: SECRET_PAT,
      })

      const nextSessionService = createAuthService({
        patStore: createPatStore({
          repository: context.repository,
          safeStorage: createFakeSafeStorage(false),
        }),
        probeGhCli: async () => ({ available: false, authenticated: false, token: null }),
      })
      await expect(nextSessionService.getAccessToken()).resolves.toBeNull()

      const removed = await context.service.removePat()
      expect(removed).toEqual({
        authenticated: false,
        method: 'unauthenticated',
        keyringAvailable: false,
        pat: { configured: false, storage: null },
        ghCli: { available: false, authenticated: false },
      })
      await expect(context.service.getAccessToken()).resolves.toBeNull()
    } finally {
      context.connection.close()
    }
  })

  it('validates PAT input without echoing the token', async () => {
    const context = setup()
    try {
      const error = await context.service
        .setPat('github_pat_with space')
        .catch((caught: unknown) => caught)
      expect(error).toBeInstanceOf(Error)
      expect((error as Error).message).toBe('Invalid GitHub personal access token')
      expect((error as Error).message).not.toContain('github_pat_with space')
    } finally {
      context.connection.close()
    }
  })

  it('never writes tokens to the console during PAT and gh CLI resolution', async () => {
    const context = setup()
    const spies = [
      vi.spyOn(console, 'log').mockImplementation(() => {}),
      vi.spyOn(console, 'info').mockImplementation(() => {}),
      vi.spyOn(console, 'warn').mockImplementation(() => {}),
      vi.spyOn(console, 'error').mockImplementation(() => {}),
      vi.spyOn(console, 'debug').mockImplementation(() => {}),
    ]

    try {
      context.setGhState({
        available: true,
        authenticated: true,
        token: SECRET_GH_TOKEN,
      })
      await context.service.getStatus()
      await context.service.setPat(SECRET_PAT)
      await context.service.getStatus()
      await context.service.getAccessToken()
      await context.service.removePat()
      await context.service.getAccessToken()

      for (const spy of spies) {
        for (const call of spy.mock.calls) {
          const serialized = call.map((value) => String(value)).join(' ')
          expect(serialized).not.toContain(SECRET_PAT)
          expect(serialized).not.toContain(SECRET_GH_TOKEN)
        }
      }
    } finally {
      for (const spy of spies) {
        spy.mockRestore()
      }
      context.connection.close()
    }
  })
})
