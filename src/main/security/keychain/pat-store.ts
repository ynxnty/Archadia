import type { GithubPatStorage } from '@shared-contracts/domain'
import type { GithubCredentialRepository } from '../../db/repositories/github-credentials'
import type { SafeStorageAdapter } from './safe-storage'

export interface PatStoreStatus {
  configured: boolean
  storage: GithubPatStorage | null
}

export interface PatStore {
  isKeyringAvailable: () => boolean
  getPat: () => string | null
  getStatus: () => PatStoreStatus
  setPat: (token: string) => void
  removePat: () => boolean
}

export interface PatStoreDependencies {
  repository: GithubCredentialRepository
  safeStorage: SafeStorageAdapter
}

function isEncryptionAvailable(safeStorage: SafeStorageAdapter): boolean {
  try {
    return safeStorage.isEncryptionAvailable()
  } catch {
    return false
  }
}

export function createPatStore(dependencies: PatStoreDependencies): PatStore {
  const { repository, safeStorage } = dependencies
  let memoryPat: string | null = null

  const decryptStoredPat = (): string | null => {
    const stored = repository.readEncryptedPat()
    if (!stored) {
      return null
    }

    try {
      const decrypted = safeStorage.decryptString(Buffer.from(stored, 'base64'))
      return decrypted.length > 0 ? decrypted : null
    } catch {
      return null
    }
  }

  const getStatus = (): PatStoreStatus => {
    if (isEncryptionAvailable(safeStorage)) {
      const decrypted = decryptStoredPat()
      return decrypted
        ? { configured: true, storage: 'keychain' }
        : { configured: false, storage: null }
    }

    return memoryPat
      ? { configured: true, storage: 'memory' }
      : { configured: false, storage: null }
  }

  return {
    isKeyringAvailable: () => isEncryptionAvailable(safeStorage),
    getPat: () => {
      if (isEncryptionAvailable(safeStorage)) {
        return decryptStoredPat()
      }
      return memoryPat
    },
    getStatus,
    setPat: (token) => {
      if (!isEncryptionAvailable(safeStorage)) {
        memoryPat = token
        return
      }

      const encrypted = safeStorage.encryptString(token)
      repository.writeEncryptedPat(encrypted.toString('base64'))
      memoryPat = null
    },
    removePat: () => {
      memoryPat = null
      return repository.deletePat()
    },
  }
}
