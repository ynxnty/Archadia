import { resolve } from 'node:path'
import { type AelStatusCheckResult, SUPPORTED_AEL_VERSION } from '@shared-contracts/domain'
import { z } from 'zod'
import { type AelRunner, AelRunnerError } from '../ael-runner'
import { describeRunnerError, hasAelDirectory } from './ael-spec'

const aelCheckDiagnosticSchema = z.looseObject({
  severity: z.string(),
  rule: z.string(),
  message: z.string(),
})

const aelCheckReportSchema = z.looseObject({
  diagnostics: z.array(aelCheckDiagnosticSchema),
})

function errorResult(
  status: 'unsupported-version' | 'cli-error',
  errorCode: string,
  errorMessage: string,
  aelVersion: string | null,
): AelStatusCheckResult {
  return {
    status,
    violationCount: 0,
    aelVersion,
    supportedVersion: SUPPORTED_AEL_VERSION,
    errorCode,
    errorMessage,
  }
}

export async function loadAelStatus(
  runner: AelRunner,
  requestedRootPath: string,
): Promise<AelStatusCheckResult> {
  const rootPath = resolve(requestedRootPath)

  if (!(await hasAelDirectory(rootPath))) {
    return {
      status: 'no-spec',
      violationCount: 0,
      aelVersion: null,
      supportedVersion: SUPPORTED_AEL_VERSION,
      errorCode: null,
      errorMessage: null,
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
    const result = await runner.runJson(['check', '--json'], aelCheckReportSchema, {
      cwd: rootPath,
    })
    const violationCount = result.data.diagnostics.length
    return {
      status: violationCount > 0 ? 'violations' : 'valid',
      violationCount,
      aelVersion,
      supportedVersion: SUPPORTED_AEL_VERSION,
      errorCode: null,
      errorMessage: null,
    }
  } catch (error) {
    if (error instanceof AelRunnerError) {
      const described = describeRunnerError(error)
      return errorResult('cli-error', described.code, described.message, aelVersion)
    }
    return errorResult('cli-error', 'AEL_CLI_ERROR', 'The AEL CLI command failed', aelVersion)
  }
}
