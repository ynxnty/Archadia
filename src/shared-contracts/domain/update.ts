export const UPDATE_CHECK_STATUSES = ['update-available', 'up-to-date', 'check-failed'] as const

export type UpdateCheckStatus = (typeof UPDATE_CHECK_STATUSES)[number]

export interface UpdateCheckResult {
  status: UpdateCheckStatus
  currentVersion: string
  latestVersion: string | null
  releaseUrl: string | null
  checkedAt: string
}
