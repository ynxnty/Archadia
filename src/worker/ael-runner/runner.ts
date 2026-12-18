import { spawn } from 'node:child_process'
import type { ZodType } from 'zod'
import { AelRunnerError } from './errors'
import { type AelExitStatus, interpretAelExitCode } from './exit-codes'

export const DEFAULT_AEL_TIMEOUT_MS = 30_000

const VERSION_PATTERN = /^ael (\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?)$/

export interface AelRunnerOptions {
  readonly binaryPath: string
  readonly defaultTimeoutMs?: number
}

export interface AelRunOptions {
  readonly cwd?: string
  readonly timeoutMs?: number
  readonly env?: NodeJS.ProcessEnv
}

export interface AelExecutionResult {
  readonly exitCode: number | null
  readonly signal: NodeJS.Signals | null
  readonly status: AelExitStatus
  readonly timedOut: boolean
  readonly ok: boolean
  readonly stdout: string
  readonly stderr: string
  readonly durationMs: number
}

export interface AelJsonResult<T> extends AelExecutionResult {
  readonly data: T
}

export interface AelRunner {
  run: (args: readonly string[], options?: AelRunOptions) => Promise<AelExecutionResult>
  runJson: <T>(
    args: readonly string[],
    schema: ZodType<T>,
    options?: AelRunOptions,
  ) => Promise<AelJsonResult<T>>
  version: (options?: AelRunOptions) => Promise<string>
}

function isVersionCommand(args: readonly string[]): boolean {
  return args.length > 0 && (args[0] === '--version' || args[0] === '-V')
}

export function isAllowedAelCommand(args: readonly string[]): boolean {
  if (args.length === 0) {
    return false
  }
  if (isVersionCommand(args)) {
    return args.length === 1
  }
  if (args[0] === 'map' || args[0] === 'inspect' || args[0] === 'check') {
    return true
  }
  if (args[0] === 'dev' && args[1] === 'json-schema') {
    return true
  }
  return false
}

function withNoDaemonFlag(args: readonly string[]): string[] {
  if (isVersionCommand(args) || args.includes('--no-daemon')) {
    return [...args]
  }
  return [...args, '--no-daemon']
}

export function createAelRunner(options: AelRunnerOptions): AelRunner {
  const defaultTimeoutMs = options.defaultTimeoutMs ?? DEFAULT_AEL_TIMEOUT_MS

  function run(
    args: readonly string[],
    runOptions: AelRunOptions = {},
  ): Promise<AelExecutionResult> {
    if (!isAllowedAelCommand(args)) {
      return Promise.reject(
        new AelRunnerError(
          'AEL_DISALLOWED_COMMAND',
          'Only read-only AEL CLI commands are allowed',
          { status: args[0] ?? 'empty' },
        ),
      )
    }

    const timeoutMs = runOptions.timeoutMs ?? defaultTimeoutMs
    const startedAt = performance.now()

    return new Promise((resolve, reject) => {
      let timedOut = false
      let settled = false
      const stdoutChunks: Buffer[] = []
      const stderrChunks: Buffer[] = []

      const child = spawn(options.binaryPath, withNoDaemonFlag(args), {
        cwd: runOptions.cwd,
        env: {
          ...process.env,
          ...runOptions.env,
          AEL_NO_DAEMON: '1',
        },
        shell: false,
        stdio: ['ignore', 'pipe', 'pipe'],
        windowsHide: true,
      })

      const timer = setTimeout(() => {
        timedOut = true
        child.kill('SIGKILL')
      }, timeoutMs)

      const finish = (callback: () => void) => {
        if (settled) {
          return
        }
        settled = true
        clearTimeout(timer)
        callback()
      }

      child.stdout.on('data', (chunk: Buffer) => {
        stdoutChunks.push(Buffer.from(chunk))
      })
      child.stderr.on('data', (chunk: Buffer) => {
        stderrChunks.push(Buffer.from(chunk))
      })

      child.on('error', (error) => {
        finish(() => {
          reject(
            new AelRunnerError('AEL_SPAWN_FAILED', `Failed to start the AEL CLI: ${error.message}`),
          )
        })
      })

      child.on('close', (code, signal) => {
        finish(() => {
          const explanation = interpretAelExitCode(code, signal, timedOut)
          resolve({
            exitCode: code,
            signal,
            status: explanation.status,
            timedOut: explanation.timedOut,
            ok: explanation.ok,
            stdout: Buffer.concat(stdoutChunks).toString('utf8'),
            stderr: Buffer.concat(stderrChunks).toString('utf8'),
            durationMs: performance.now() - startedAt,
          })
        })
      })
    })
  }

  async function runJson<T>(
    args: readonly string[],
    schema: ZodType<T>,
    runOptions: AelRunOptions = {},
  ): Promise<AelJsonResult<T>> {
    const execution = await run(args, runOptions)
    if (execution.timedOut) {
      throw new AelRunnerError('AEL_TIMEOUT', 'The AEL CLI command timed out', {
        exitCode: execution.exitCode,
        status: execution.status,
      })
    }

    let parsed: unknown
    if (execution.stdout.trim().length > 0) {
      try {
        parsed = JSON.parse(execution.stdout)
      } catch {
        parsed = undefined
      }
    }

    if (parsed === undefined) {
      if (!execution.ok) {
        throw new AelRunnerError(
          'AEL_EXIT_CODE',
          `The AEL CLI command exited with status "${execution.status}"`,
          {
            exitCode: execution.exitCode,
            status: execution.status,
            stderr: execution.stderr.trim(),
          },
        )
      }
      throw new AelRunnerError('AEL_INVALID_JSON', 'The AEL CLI did not return valid JSON', {
        exitCode: execution.exitCode,
        status: execution.status,
        stderr: execution.stderr.trim(),
      })
    }

    const validation = schema.safeParse(parsed)
    if (!validation.success) {
      throw new AelRunnerError(
        'AEL_INVALID_OUTPUT',
        'The AEL CLI returned output that did not match the expected schema',
        {
          exitCode: execution.exitCode,
          status: execution.status,
          issues: validation.error.issues.map((issue) => issue.message),
        },
      )
    }

    return { ...execution, data: validation.data }
  }

  async function version(runOptions: AelRunOptions = {}): Promise<string> {
    const execution = await run(['--version'], runOptions)
    if (execution.timedOut) {
      throw new AelRunnerError('AEL_TIMEOUT', 'The AEL CLI version command timed out', {
        exitCode: execution.exitCode,
        status: execution.status,
      })
    }
    if (!execution.ok) {
      throw new AelRunnerError(
        'AEL_EXIT_CODE',
        `The AEL CLI version command exited with status "${execution.status}"`,
        {
          exitCode: execution.exitCode,
          status: execution.status,
          stderr: execution.stderr.trim(),
        },
      )
    }

    const match = VERSION_PATTERN.exec(execution.stdout.trim())
    if (!match?.[1]) {
      throw new AelRunnerError('AEL_INVALID_OUTPUT', 'The AEL CLI returned an invalid version', {
        exitCode: execution.exitCode,
        status: execution.status,
      })
    }
    return match[1]
  }

  return { run, runJson, version }
}
