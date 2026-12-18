import { mkdirSync, mkdtempSync, realpathSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { MessageChannel } from 'node:worker_threads'
import { createORPCClient } from '@orpc/client'
import { RPCLink } from '@orpc/client/message-port'
import type { WorkerRpcClient } from '@shared-contracts/rpc'
import { afterEach, describe, expect, it } from 'vitest'
import {
  type AelExecutionResult,
  type AelJsonResult,
  type AelRunner,
  AelRunnerError,
  createAelRunner,
  resolveAelBinaryPath,
} from '../ael-runner'
import { createWorkerRpcHandler } from './handler'
import { createWorkerRouter } from './router'

const tempDirectories: string[] = []
const repoRoot = resolve(import.meta.dirname, '../../..')

afterEach(() => {
  for (const directory of tempDirectories.splice(0)) {
    rmSync(directory, { recursive: true, force: true })
  }
})

function createTempWorkspace(withAel: boolean): string {
  const directory = realpathSync(mkdtempSync(join(tmpdir(), 'archadia-ael-worker-')))
  tempDirectories.push(directory)
  if (withAel) {
    mkdirSync(join(directory, '.ael'))
  }
  return directory
}

function successExecution(): AelExecutionResult {
  return {
    exitCode: 0,
    signal: null,
    status: 'success',
    timedOut: false,
    ok: true,
    stdout: '{}',
    stderr: '',
    durationMs: 1,
  }
}

function stubRunner(overrides: Partial<AelRunner>): AelRunner {
  return {
    run: () => Promise.resolve(successExecution()),
    runJson: <T>() =>
      Promise.resolve({ ...successExecution(), data: {} as T }) as Promise<AelJsonResult<T>>,
    version: () => Promise.resolve('0.3.0'),
    ...overrides,
  }
}

function connect(runner: AelRunner) {
  const { port1: serverPort, port2: clientPort } = new MessageChannel()
  const handler = createWorkerRpcHandler(createWorkerRouter({ aelRunner: runner }))
  handler.upgrade(serverPort)
  serverPort.start()

  const link = new RPCLink({ port: clientPort })
  const client = createORPCClient<WorkerRpcClient>(link)
  clientPort.start()

  return {
    client,
    close: () => {
      serverPort.close()
      clientPort.close()
    },
  }
}

function resolveContractBinary(): string {
  const override = process.env.ARCHADIA_AEL_BINARY
  if (override) {
    return override
  }
  try {
    return resolveAelBinaryPath({ projectRoot: repoRoot })
  } catch {
    return 'ael'
  }
}

describe('worker AEL spec loading RPC', () => {
  it('loads the Archadia .ael fixture and returns components, bindings, uses, invariants, and flows', async () => {
    const runner = createAelRunner({
      binaryPath: resolveContractBinary(),
      defaultTimeoutMs: 60_000,
    })
    const connection = connect(runner)

    try {
      const result = await connection.client.ael.loadSpec({ rootPath: repoRoot })

      expect(result).toMatchObject({
        status: 'ready',
        aelVersion: '0.3.0',
        supportedVersion: '0.3.0',
        errorCode: null,
        errorMessage: null,
      })
      const snapshot = result.snapshot
      expect(snapshot).not.toBeNull()
      if (!snapshot) {
        return
      }

      const componentIds = snapshot.components.map((component) => component.id)
      expect(componentIds).toEqual(
        expect.arrayContaining([
          'renderer_fsd',
          'orpc_bridge',
          'main_process',
          'keychain_vault',
          'sqlite_drizzle',
          'github_sync',
          'utility_process',
          'ael_runner',
          'ael_adr_parser',
        ]),
      )
      expect(snapshot.bindings).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            componentId: 'renderer_fsd',
            owns: ['src/renderer/**'],
          }),
        ]),
      )
      expect(snapshot.uses).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            sourceComponentId: 'renderer_fsd',
            targetComponentId: 'orpc_bridge',
          }),
        ]),
      )
      expect(snapshot.invariants).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ id: 'workspace_read_only', category: 'security' }),
        ]),
      )
      expect(snapshot.flows).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            id: 'workspace_registration',
            mode: 'pipeline',
          }),
        ]),
      )
    } finally {
      connection.close()
    }
  }, 60_000)

  it('distinguishes a missing .ael directory from other errors', async () => {
    let versionCalls = 0
    const runner = stubRunner({
      version: () => {
        versionCalls += 1
        return Promise.resolve('0.3.0')
      },
    })
    const connection = connect(runner)

    try {
      const result = await connection.client.ael.loadSpec({
        rootPath: createTempWorkspace(false),
      })
      expect(result).toMatchObject({
        status: 'no-spec',
        aelVersion: null,
        supportedVersion: '0.3.0',
        errorCode: null,
        errorMessage: null,
        snapshot: null,
      })
      expect(versionCalls).toBe(0)
    } finally {
      connection.close()
    }
  })

  it('reports unsupported AEL versions without running map or inspect', async () => {
    let runJsonCalls = 0
    const runner = stubRunner({
      version: () => Promise.resolve('0.4.0'),
      runJson: () => {
        runJsonCalls += 1
        throw new Error('runJson should not be called')
      },
    })
    const connection = connect(runner)

    try {
      const result = await connection.client.ael.loadSpec({
        rootPath: createTempWorkspace(true),
      })
      expect(result).toMatchObject({
        status: 'unsupported-version',
        aelVersion: '0.4.0',
        supportedVersion: '0.3.0',
        errorCode: 'UNSUPPORTED_AEL_VERSION',
        snapshot: null,
      })
      expect(runJsonCalls).toBe(0)
    } finally {
      connection.close()
    }
  })

  it('reports validation failures from Zod without leaking a snapshot', async () => {
    const runner = stubRunner({
      runJson: <T>() =>
        Promise.resolve({ ...successExecution(), data: { unexpected: true } as T }) as Promise<
          AelJsonResult<T>
        >,
    })
    const connection = connect(runner)

    try {
      const result = await connection.client.ael.loadSpec({
        rootPath: createTempWorkspace(true),
      })
      expect(result).toMatchObject({
        status: 'validation-failed',
        aelVersion: '0.3.0',
        errorCode: 'AEL_VALIDATION_FAILED',
        snapshot: null,
      })
      expect(result.errorMessage).toContain('ael map --json')
    } finally {
      connection.close()
    }
  })

  it('reports CLI errors from the runner', async () => {
    const runner = stubRunner({
      runJson: () =>
        Promise.reject(
          new AelRunnerError('AEL_EXIT_CODE', 'The AEL CLI command exited with status "failure"', {
            exitCode: 1,
            status: 'failure',
            stderr: '/secret/path should not reach renderer',
          }),
        ),
    })
    const connection = connect(runner)

    try {
      const result = await connection.client.ael.loadSpec({
        rootPath: createTempWorkspace(true),
      })
      expect(result).toMatchObject({
        status: 'cli-error',
        aelVersion: '0.3.0',
        errorCode: 'AEL_EXIT_CODE',
        errorMessage: 'The AEL CLI exited with status "failure"',
        snapshot: null,
      })
      expect(result.errorMessage).not.toContain('/secret/path')
    } finally {
      connection.close()
    }
  })
})
