import { type AppearanceSettings, DEFAULT_APPEARANCE_SETTINGS } from '@shared-contracts/domain'
import { appearanceSettingsSchema } from '@shared-contracts/schemas'
import { eq } from 'drizzle-orm'
import type { ArchadiaDatabase } from '../database'
import { appMetadata } from '../schema'

const APPEARANCE_SETTINGS_KEY = 'appearance'

export interface AppearanceSettingsRepository {
  get: () => AppearanceSettings
  set: (settings: AppearanceSettings) => AppearanceSettings
}

function parseStoredSettings(value: string): AppearanceSettings {
  try {
    const parsed = appearanceSettingsSchema.safeParse(JSON.parse(value))
    if (parsed.success) {
      return parsed.data
    }
  } catch {
    // Fall through to defaults when stored JSON is corrupted.
  }
  return { ...DEFAULT_APPEARANCE_SETTINGS }
}

export function createAppearanceSettingsRepository(
  db: ArchadiaDatabase,
): AppearanceSettingsRepository {
  return {
    get: () => {
      const row = db
        .select({ value: appMetadata.value })
        .from(appMetadata)
        .where(eq(appMetadata.key, APPEARANCE_SETTINGS_KEY))
        .get()

      return row ? parseStoredSettings(row.value) : { ...DEFAULT_APPEARANCE_SETTINGS }
    },
    set: (settings) => {
      const validated = appearanceSettingsSchema.parse(settings)
      const value = JSON.stringify(validated)

      db.insert(appMetadata)
        .values({ key: APPEARANCE_SETTINGS_KEY, value })
        .onConflictDoUpdate({ target: appMetadata.key, set: { value } })
        .run()

      return validated
    },
  }
}
