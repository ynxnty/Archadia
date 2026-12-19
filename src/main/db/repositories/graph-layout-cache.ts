import type { GraphLayoutComputation } from '@shared-contracts/domain'
import { eq } from 'drizzle-orm'
import type { ArchadiaDatabase } from '../database'
import { graphLayoutCache } from '../schema'

export interface GraphLayoutCacheRepository {
  get: (inputHash: string) => GraphLayoutComputation | undefined
  save: (inputHash: string, mode: string, result: GraphLayoutComputation, createdAt: string) => void
}

export function createGraphLayoutCacheRepository(db: ArchadiaDatabase): GraphLayoutCacheRepository {
  return {
    get: (inputHash) => {
      const row = db
        .select({ result: graphLayoutCache.result })
        .from(graphLayoutCache)
        .where(eq(graphLayoutCache.inputHash, inputHash))
        .get()
      return row?.result
    },
    save: (inputHash, mode, result, createdAt) => {
      db.insert(graphLayoutCache)
        .values({ inputHash, mode, result, createdAt })
        .onConflictDoUpdate({
          target: graphLayoutCache.inputHash,
          set: { mode, result, createdAt },
        })
        .run()
    },
  }
}
