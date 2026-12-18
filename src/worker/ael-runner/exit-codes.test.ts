import { describe, expect, it } from 'vitest'
import { AEL_EXIT_CODE_MEANINGS, AEL_KNOWN_EXIT_CODES, interpretAelExitCode } from './exit-codes'

describe('AEL exit code interpretation', () => {
  it('maps the documented exit codes to their meanings', () => {
    expect(AEL_KNOWN_EXIT_CODES).toEqual([0, 1, 2, 3, 70])
    expect(AEL_EXIT_CODE_MEANINGS).toEqual({
      0: 'success',
      1: 'failure',
      2: 'usage-error',
      3: 'spec-readonly',
      70: 'internal-error',
    })
  })

  it('marks only exit code 0 as ok', () => {
    expect(interpretAelExitCode(0)).toMatchObject({ status: 'success', ok: true, timedOut: false })
    for (const exitCode of [1, 2, 3, 70, 4, 255]) {
      expect(interpretAelExitCode(exitCode)).toMatchObject({
        status: expect.any(String),
        ok: false,
      })
    }
  })

  it('treats timeouts before exit code mapping', () => {
    expect(interpretAelExitCode(null, 'SIGKILL', true)).toEqual({
      exitCode: null,
      signal: 'SIGKILL',
      status: 'timeout',
      timedOut: true,
      ok: false,
    })
  })

  it('marks unknown exit codes or signals as unknown failures', () => {
    expect(interpretAelExitCode(4)).toMatchObject({ status: 'unknown', ok: false })
    expect(interpretAelExitCode(null, 'SIGTERM')).toMatchObject({
      status: 'unknown',
      signal: 'SIGTERM',
      ok: false,
    })
  })
})
