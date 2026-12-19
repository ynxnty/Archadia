import { stat } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { type AelSpecLoadResult, SUPPORTED_AEL_VERSION } from '@shared-contracts/domain'
import { z } from 'zod'
import { type AelRunner, AelRunnerError } from '../ael-runner'
import { parseAelSpec } from '../parser'

function errorResult(
  status: 'unsupported-version' | 'validation-failed' | 'cli-error',
  errorCode: string,
  errorMessage: string,
  aelVersion: string | null,
): AelSpecLoadResult {
  return {
    status,
    aelVersion,
    supportedVersion: SUPPORTED_AEL_VERSION,
    errorCode,
    errorMessage,
    snapshot: null,
  }
}

export function describeRunnerError(error: unknown): { code: string; message: string } {
  if (error instanceof AelRunnerError) {
    switch (error.code) {
      case 'AEL_BINARY_NOT_FOUND':
        return {
          code: 'AEL_BINARY_NOT_FOUND',
          message: 'The bundled AEL CLI binary could not be found',
        }
      case 'AEL_DISALLOWED_COMMAND':
        return { code: 'AEL_DISALLOWED_COMMAND', message: 'The AEL CLI command is not allowed' }
      case 'AEL_SPAWN_FAILED':
        return { code: 'AEL_SPAWN_FAILED', message: 'Failed to start the AEL CLI' }
      case 'AEL_TIMEOUT':
        return { code: 'AEL_TIMEOUT', message: 'The AEL CLI command timed out' }
      case 'AEL_EXIT_CODE':
        return {
          code: 'AEL_EXIT_CODE',
          message: `The AEL CLI exited with status "${error.details.status ?? 'unknown'}"`,
        }
      case 'AEL_INVALID_JSON':
        return { code: 'AEL_INVALID_JSON', message: 'The AEL CLI did not return valid JSON' }
      case 'AEL_INVALID_OUTPUT':
        return {
          code: 'AEL_INVALID_OUTPUT',
          message: 'The AEL CLI returned output that did not match the expected schema',
        }
    }
  }
  return { code: 'AEL_CLI_ERROR', message: 'The AEL CLI command failed' }
}

export async function hasAelDirectory(rootPath: string): Promise<boolean> {
  try {
    return (await stat(join(rootPath, '.ael'))).isDirectory()
  } catch {
    return false
  }
}

export async function loadAelSpec(
  runner: AelRunner,
  requestedRootPath: string,
): Promise<AelSpecLoadResult> {
  const rootPath = resolve(requestedRootPath)

  if (!(await hasAelDirectory(rootPath))) {
    return {
      status: 'no-spec',
      aelVersion: null,
      supportedVersion: SUPPORTED_AEL_VERSION,
      errorCode: null,
      errorMessage: null,
      snapshot: null,
    }
  }

  let aelVersion: string
  try {
    aelVersion = await runner.version({ cwd: rootPath })
  } catch (error) {
    const described = describeRunnerError(error)
    return errorResult('cli-error', described.code, described.message, null)
  }

  if (aelVersion !== SUPPORTED_AEL_VERSION) {
    return errorResult(
      'unsupported-version',
      'UNSUPPORTED_AEL_VERSION',
      `AEL ${aelVersion} is not supported; expected ${SUPPORTED_AEL_VERSION}`,
      aelVersion,
    )
  }

  try {
    const mapResult = await runner.runJson(['map', '--json'], z.unknown(), { cwd: rootPath })
    if (!mapResult.ok) {
      const described = describeRunnerError(
        new AelRunnerError('AEL_EXIT_CODE', 'The AEL CLI exited with a non-zero status', {
          exitCode: mapResult.exitCode,
          status: mapResult.status,
        }),
      )
      return errorResult('cli-error', described.code, described.message, aelVersion)
    }

    const inspectResult = await runner.runJson(['inspect', '--all', '--json'], z.unknown(), {
      cwd: rootPath,
    })
    if (!inspectResult.ok) {
      const described = describeRunnerError(
        new AelRunnerError('AEL_EXIT_CODE', 'The AEL CLI exited with a non-zero status', {
          exitCode: inspectResult.exitCode,
          status: inspectResult.status,
        }),
      )
      return errorResult('cli-error', described.code, described.message, aelVersion)
    }

    const parsed = parseAelSpec(mapResult.data, inspectResult.data)
    if (!parsed.ok) {
      const shown = parsed.issues.slice(0, 10).join('; ')
      const message =
        parsed.issues.length > 10 ? `${shown}; ... (${parsed.issues.length - 10} more)` : shown
      return errorResult(
        'validation-failed',
        'AEL_VALIDATION_FAILED',
        message.length > 0 ? message : 'The AEL CLI returned unexpected JSON',
        aelVersion,
      )
    }

    return {
      status: 'ready',
      aelVersion,
      supportedVersion: SUPPORTED_AEL_VERSION,
      errorCode: null,
      errorMessage: null,
      snapshot: parsed.snapshot,
    }
  } catch (error) {
    const described = describeRunnerError(error)
    return errorResult('cli-error', described.code, described.message, aelVersion)
  }
}
