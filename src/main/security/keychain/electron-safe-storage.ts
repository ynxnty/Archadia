import { safeStorage } from 'electron'
import type { SafeStorageAdapter } from './safe-storage'

export function createElectronSafeStorage(): SafeStorageAdapter {
  return {
    isEncryptionAvailable: () => safeStorage.isEncryptionAvailable(),
    encryptString: (plainText) => safeStorage.encryptString(plainText),
    decryptString: (encrypted) => safeStorage.decryptString(encrypted),
  }
}
