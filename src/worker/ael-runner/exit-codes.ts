export const AEL_EXIT_CODE_MEANINGS = {
  0: 'success',
  1: 'failure',
  2: 'usage-error',
  3: 'spec-readonly',
  70: 'internal-error',
} as const

export type AelKnownExitCode = keyof typeof AEL_EXIT_CODE_MEANINGS

export const AEL_KNOWN_EXIT_CODES = Object.keys(AEL_EXIT_CODE_MEANINGS)
  .map(Number)
  .sort((left, right) => left - right) as AelKnownExitCode[]

export type AelExitStatus =
  (typeof AEL_EXIT_CODE_MEANINGS)[AelKnownExitCode] | 'timeout' | 'unknown'

export interface AelExitExplanation {
  readonly exitCode: number | null
  readonly signal: NodeJS.Signals | null
  readonly status: AelExitStatus
  readonly timedOut: boolean
  readonly ok: boolean
}

function isKnownExitCode(value: number): value is AelKnownExitCode {
  return Object.hasOwn(AEL_EXIT_CODE_MEANINGS, value)
}

export function interpretAelExitCode(
  exitCode: number | null,
  signal: NodeJS.Signals | null = null,
  timedOut = false,
): AelExitExplanation {
  if (timedOut) {
    return {
      exitCode,
      signal,
      status: 'timeout',
      timedOut: true,
      ok: false,
    }
  }

  if (exitCode !== null && isKnownExitCode(exitCode)) {
    const status = AEL_EXIT_CODE_MEANINGS[exitCode]
    return {
      exitCode,
      signal,
      status,
      timedOut: false,
      ok: status === 'success',
    }
  }

  return {
    exitCode,
    signal,
    status: 'unknown',
    timedOut: false,
    ok: false,
  }
}
