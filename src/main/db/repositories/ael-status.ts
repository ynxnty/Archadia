import {
  AEL_STATUS_STATES,
  type AelStatusCheckResult,
  type AelStatusState,
  type AelStatusView,
} from '@shared-contracts/domain'
import { eq } from 'drizzle-orm'
import type { ArchadiaDatabase } from '../database'
import { aelStatusStates } from '../schema'

export interface AelStatusRepository {
  get: (workspaceId: string) => AelStatusView | undefined
  save: (workspaceId: string, result: AelStatusCheckResult, checkedAt: string) => AelStatusView
}

function parseStatus(value: string): AelStatusState {
  return (AEL_STATUS_STATES as readonly string[]).includes(value)
    ? (value as AelStatusState)
    : 'cli-error'
}

export function createAelStatusRepository(db: ArchadiaDatabase): AelStatusRepository {
  return {
    get: (workspaceId) => {
      const row = db
        .select()
        .from(aelStatusStates)
        .where(eq(aelStatusStates.workspaceId, workspaceId))
        .get()
      if (!row) {
        return undefined
      }
      return {
        workspaceId,
        status: parseStatus(row.status),
        violationCount: row.violationCount,
        aelVersion: row.aelVersion,
        supportedVersion: row.supportedVersion ?? '0.3.0',
        errorCode: row.errorCode,
        errorMessage: row.errorMessage,
        checkedAt: row.checkedAt,
      }
    },
    save: (workspaceId, result, checkedAt) => {
      db.insert(aelStatusStates)
        .values({
          workspaceId,
          status: result.status,
          violationCount: result.violationCount,
          aelVersion: result.aelVersion,
          supportedVersion: result.supportedVersion,
          errorCode: result.errorCode,
          errorMessage: result.errorMessage,
          checkedAt,
        })
        .onConflictDoUpdate({
          target: aelStatusStates.workspaceId,
          set: {
            status: result.status,
            violationCount: result.violationCount,
            aelVersion: result.aelVersion,
            supportedVersion: result.supportedVersion,
            errorCode: result.errorCode,
            errorMessage: result.errorMessage,
            checkedAt,
          },
        })
        .run()
      return { ...result, workspaceId, checkedAt }
    },
  }
}
