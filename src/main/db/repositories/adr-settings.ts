import { eq } from 'drizzle-orm'
import type { ArchadiaDatabase } from '../database'
import { workspaceSettings } from '../schema'

export interface AdrSettingsRepository {
  getDirectory: (workspaceId: string) => string | null
  setDirectory: (workspaceId: string, directory: string | null) => string | null
}

export function createAdrSettingsRepository(db: ArchadiaDatabase): AdrSettingsRepository {
  return {
    getDirectory: (workspaceId) => {
      const row = db
        .select({ adrDirectory: workspaceSettings.adrDirectory })
        .from(workspaceSettings)
        .where(eq(workspaceSettings.workspaceId, workspaceId))
        .get()
      return row?.adrDirectory ?? null
    },
    setDirectory: (workspaceId, directory) => {
      const normalized = directory?.trim() ? directory.trim() : null
      db.insert(workspaceSettings)
        .values({ workspaceId, adrDirectory: normalized })
        .onConflictDoUpdate({
          target: workspaceSettings.workspaceId,
          set: { adrDirectory: normalized },
        })
        .run()
      return normalized
    },
  }
}
