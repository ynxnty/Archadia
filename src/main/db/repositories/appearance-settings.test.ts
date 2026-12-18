import { describe, expect, it } from 'vitest'
import { createInMemoryDatabase } from '../database'
import { appMetadata } from '../schema'
import { createAppearanceSettingsRepository } from './appearance-settings'

describe('appearance settings repository', () => {
  it('returns defaults when nothing has been stored yet', () => {
    const connection = createInMemoryDatabase()

    try {
      const repository = createAppearanceSettingsRepository(connection.db)
      expect(repository.get()).toEqual({ theme: 'light', motionEnabled: true })
    } finally {
      connection.close()
    }
  })

  it('stores and updates appearance settings in app_metadata', () => {
    const connection = createInMemoryDatabase()

    try {
      const repository = createAppearanceSettingsRepository(connection.db)
      repository.set({ theme: 'dark', motionEnabled: false })
      expect(repository.get()).toEqual({ theme: 'dark', motionEnabled: false })

      repository.set({ theme: 'light', motionEnabled: false })
      expect(repository.get()).toEqual({ theme: 'light', motionEnabled: false })
    } finally {
      connection.close()
    }
  })

  it('falls back to defaults when the stored value is corrupted', () => {
    const connection = createInMemoryDatabase()

    try {
      connection.db.insert(appMetadata).values({ key: 'appearance', value: '{not-json' }).run()

      const repository = createAppearanceSettingsRepository(connection.db)
      expect(repository.get()).toEqual({ theme: 'light', motionEnabled: true })
    } finally {
      connection.close()
    }
  })
})
