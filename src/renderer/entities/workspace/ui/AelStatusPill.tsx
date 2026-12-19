import type { AelStatusCheckResult } from '@shared-contracts/domain'
import { StatusPill } from '@/shared/ui'

export type AelStatusSummary = Pick<AelStatusCheckResult, 'status' | 'violationCount'>

export interface AelStatusPillProps {
  status: AelStatusSummary
  testId?: string | undefined
}

export function getAelStatusLabel(status: AelStatusSummary): string {
  switch (status.status) {
    case 'valid':
      return 'Valid'
    case 'violations':
      return status.violationCount === 1 ? '1 violation' : `${status.violationCount} violations`
    case 'no-spec':
      return 'No AEL spec'
    case 'unsupported-version':
      return 'Unsupported AEL'
    case 'cli-error':
      return 'Check failed'
  }
}

export function AelStatusPill({ status, testId }: AelStatusPillProps) {
  const label = getAelStatusLabel(status)
  return (
    <span data-testid={testId} title={`AEL Status: ${label}`}>
      <StatusPill status={label} />
    </span>
  )
}
