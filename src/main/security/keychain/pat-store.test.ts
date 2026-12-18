import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { createInMemoryDatabase, openAppDatabase } from '../../db/database'
import { createGithubCredentialRepository } from '../../db/repositories/github-credentials'
import { appMetadata } from '../../db/schema'
import { createPatStore } from './pat-store'
import type { SafeStorageAdapter } from './safe-storage'

const tempDirectories: string[] = []

afterEach(() => {
  for (const directory of tempDirectories.splice(0)) {
    rmSync(directory, { recursive: true, force: true })
  }
})

function createTempDirectory(): string {
  const directory = mkdtempSync(join(tmpdir(), 'archadia-pat-store-'))
  tempDirectories.push(directory)
  return directory
}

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

describe('PAT store', () => {
  it('encrypts the PAT in the keychain-backed repository and never stores plaintext', () => {
    const connection = createInMemoryDatabase()
    const token = 'github_pat_test_secret_12345'

    try {
      const repository = createGithubCredentialRepository(connection.db)
      const store = createPatStore({
        repository,
        safeStorage: createFakeSafeStorage(true),
      })

      store.setPat(token)

      const stored = repository.readEncryptedPat()
      expect(stored).not.toBeNull()
      expect(stored).not.toContain(token)
      expect(connection.db.select().from(appMetadata).all()).toEqual([
        { key: 'github.pat.ciphertext', value: stored },
      ])
      expect(store.getPat()).toBe(token)
      expect(store.getStatus()).toEqual({ configured: true, storage: 'keychain' })

      const reloadedStore = createPatStore({
        repository: createGithubCredentialRepository(connection.db),
        safeStorage: createFakeSafeStorage(true),
      })
      expect(reloadedStore.getPat()).toBe(token)

      expect(reloadedStore.removePat()).toBe(true)
      expect(reloadedStore.getPat()).toBeNull()
      expect(reloadedStore.getStatus()).toEqual({ configured: false, storage: null })
      expect(connection.db.select().from(appMetadata).all()).toEqual([])
    } finally {
      connection.close()
    }
  })

  it('keeps plaintext token bytes out of the SQLite database files', () => {
    const userDataPath = createTempDirectory()
    const token = 'github_pat_file_plaintext_secret_98765'
    const connection = openAppDatabase(userDataPath)

    try {
      const store = createPatStore({
        repository: createGithubCredentialRepository(connection.db),
        safeStorage: createFakeSafeStorage(true),
      })
      store.setPat(token)
      expect(connection.db.select().from(appMetadata).all()).toHaveLength(1)
    } finally {
      connection.close()
    }

    for (const fileName of ['archadia.db', 'archadia.db-wal']) {
      const filePath = join(userDataPath, fileName)
      if (!existsSync(filePath)) {
        continue
      }
      const bytes = readFileSync(filePath)
      expect(bytes.includes(Buffer.from(token, 'utf8'))).toBe(false)
    }
  })

  it('keeps the PAT only in memory when the keyring is unavailable', () => {
    const connection = createInMemoryDatabase()
    const token = 'github_pat_memory_only_12345'

    try {
      const repository = createGithubCredentialRepository(connection.db)
      const store = createPatStore({
        repository,
        safeStorage: createFakeSafeStorage(false),
      })

      store.setPat(token)

      expect(store.isKeyringAvailable()).toBe(false)
      expect(store.getPat()).toBe(token)
      expect(store.getStatus()).toEqual({ configured: true, storage: 'memory' })
      expect(repository.readEncryptedPat()).toBeNull()
      expect(connection.db.select().from(appMetadata).all()).toEqual([])

      const nextSessionStore = createPatStore({
        repository: createGithubCredentialRepository(connection.db),
        safeStorage: createFakeSafeStorage(false),
      })
      expect(nextSessionStore.getPat()).toBeNull()
      expect(nextSessionStore.getStatus()).toEqual({ configured: false, storage: null })

      expect(store.removePat()).toBe(false)
      expect(store.getPat()).toBeNull()
      expect(store.getStatus()).toEqual({ configured: false, storage: null })
    } finally {
      connection.close()
    }
  })

  it('treats undecryptable ciphertext as missing', () => {
    const connection = createInMemoryDatabase()

    try {
      const repository = createGithubCredentialRepository(connection.db)
      repository.writeEncryptedPat(Buffer.from('not-a-vault-payload').toString('base64'))
      const store = createPatStore({
        repository,
        safeStorage: createFakeSafeStorage(true),
      })

      expect(store.getPat()).toBeNull()
      expect(store.getStatus()).toEqual({ configured: false, storage: null })
    } finally {
      connection.close()
    }
  })
})
