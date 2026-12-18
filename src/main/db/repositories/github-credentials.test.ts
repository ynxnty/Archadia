import { describe, expect, it } from 'vitest'
import { createInMemoryDatabase } from '../database'
import { appMetadata } from '../schema'
import { createGithubCredentialRepository } from './github-credentials'

describe('GitHub credential repository', () => {
  it('stores, updates, and deletes the encrypted PAT payload', () => {
    const connection = createInMemoryDatabase()

    try {
      const repository = createGithubCredentialRepository(connection.db)

      expect(repository.readEncryptedPat()).toBeNull()
      expect(repository.deletePat()).toBe(false)

      repository.writeEncryptedPat('ciphertext-v1')
      expect(repository.readEncryptedPat()).toBe('ciphertext-v1')

      repository.writeEncryptedPat('ciphertext-v2')
      expect(repository.readEncryptedPat()).toBe('ciphertext-v2')
      expect(connection.db.select().from(appMetadata).all()).toEqual([
        { key: 'github.pat.ciphertext', value: 'ciphertext-v2' },
      ])

      expect(repository.deletePat()).toBe(true)
      expect(repository.readEncryptedPat()).toBeNull()
      expect(repository.deletePat()).toBe(false)
    } finally {
      connection.close()
    }
  })

  it('rejects an empty encrypted payload', () => {
    const connection = createInMemoryDatabase()

    try {
      const repository = createGithubCredentialRepository(connection.db)
      expect(() => repository.writeEncryptedPat('')).toThrow(
        'Encrypted token payload must not be empty',
      )
    } finally {
      connection.close()
    }
  })
})
