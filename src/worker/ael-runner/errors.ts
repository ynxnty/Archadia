export type AelRunnerErrorCode =
  | 'AEL_BINARY_NOT_FOUND'
  | 'AEL_DISALLOWED_COMMAND'
  | 'AEL_SPAWN_FAILED'
  | 'AEL_TIMEOUT'
  | 'AEL_EXIT_CODE'
  | 'AEL_INVALID_JSON'
  | 'AEL_INVALID_OUTPUT'

export interface AelRunnerErrorDetails {
  readonly exitCode?: number | null
  readonly status?: string
  readonly stderr?: string
  readonly issues?: readonly string[]
}

export class AelRunnerError extends Error {
  readonly code: AelRunnerErrorCode
  readonly details: AelRunnerErrorDetails

  constructor(code: AelRunnerErrorCode, message: string, details: AelRunnerErrorDetails = {}) {
    super(message)
    this.name = 'AelRunnerError'
    this.code = code
    this.details = details
  }
}
