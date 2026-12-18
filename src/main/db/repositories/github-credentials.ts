import { eq } from 'drizzle-orm'
import type { ArchadiaDatabase } from '../database'
import { appMetadata } from '../schema'

const GITHUB_PAT_CIPHERTEXT_KEY = 'github.pat.ciphertext'

export interface GithubCredentialRepository {
  readEncryptedPat: () => string | null
  writeEncryptedPat: (ciphertextBase64: string) => void
  deletePat: () => boolean
}

export function createGithubCredentialRepository(db: ArchadiaDatabase): GithubCredentialRepository {
  return {
    readEncryptedPat: () => {
      const row = db
        .select({ value: appMetadata.value })
        .from(appMetadata)
        .where(eq(appMetadata.key, GITHUB_PAT_CIPHERTEXT_KEY))
        .get()
      return row?.value ?? null
    },
    writeEncryptedPat: (ciphertextBase64) => {
      if (ciphertextBase64.length === 0) {
        throw new Error('Encrypted token payload must not be empty')
      }

      db.insert(appMetadata)
        .values({ key: GITHUB_PAT_CIPHERTEXT_KEY, value: ciphertextBase64 })
        .onConflictDoUpdate({
          target: appMetadata.key,
          set: { value: ciphertextBase64 },
        })
        .run()
    },
    deletePat: () => {
      const result = db
        .delete(appMetadata)
        .where(eq(appMetadata.key, GITHUB_PAT_CIPHERTEXT_KEY))
        .run()
      return result.changes > 0
    },
  }
}
