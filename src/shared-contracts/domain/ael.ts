export const SUPPORTED_AEL_VERSION = '0.3.0'

export const AEL_SPEC_STATUSES = [
  'ready',
  'no-spec',
  'unsupported-version',
  'validation-failed',
  'cli-error',
] as const

export type AelSpecStatus = (typeof AEL_SPEC_STATUSES)[number]

export interface AelComponent {
  id: string
  title: string
  statement: string
  description: string | null
  parent: string | null
  external: boolean
  runtime: string | null
  visibility: string | null
  forbids: string[]
}

export interface AelImplBinding {
  componentId: string
  owns: string[]
  packages: string[]
  ownPurposes: Record<string, string>
}

export interface AelComponentUse {
  sourceComponentId: string
  targetComponentId: string
  purpose: string | null
  via: string[]
}

export interface AelInvariant {
  id: string
  title: string
  statement: string
  category: string | null
  scope: string[]
}

export interface AelFlowTarget {
  kind: string
  id: string
}

export interface AelFlowStep {
  target: AelFlowTarget
  action: string | null
}

export interface AelFlow {
  id: string
  title: string
  statement: string
  description: string | null
  mode: string
  trigger: AelFlowTarget | null
  steps: AelFlowStep[]
  preserves: string[]
}

export interface AelSpecSnapshot {
  components: AelComponent[]
  bindings: AelImplBinding[]
  uses: AelComponentUse[]
  invariants: AelInvariant[]
  flows: AelFlow[]
}

export interface AelSpecLoadResult {
  status: AelSpecStatus
  aelVersion: string | null
  supportedVersion: string
  errorCode: string | null
  errorMessage: string | null
  snapshot: AelSpecSnapshot | null
}

export interface AelSpecView extends AelSpecLoadResult {
  workspaceId: string
  loadedAt: string
}

export const AEL_STATUS_STATES = [
  'valid',
  'violations',
  'no-spec',
  'unsupported-version',
  'cli-error',
] as const

export type AelStatusState = (typeof AEL_STATUS_STATES)[number]

export interface AelStatusCheckResult {
  status: AelStatusState
  violationCount: number
  aelVersion: string | null
  supportedVersion: string
  errorCode: string | null
  errorMessage: string | null
}

export interface AelStatusView extends AelStatusCheckResult {
  workspaceId: string
  checkedAt: string
}
