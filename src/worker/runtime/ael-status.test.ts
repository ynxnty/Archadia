import { mkdirSync, mkdtempSync, realpathSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { MessageChannel } from 'node:worker_threads'
import { createORPCClient } from '@orpc/client'
import { RPCLink } from '@orpc/client/message-port'
import type { WorkerRpcClient } from '@shared-contracts/rpc'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { AelExecutionResult, AelJsonResult, AelRunner } from '../ael-runner'
import { AelRunnerError } from '../ael-runner'
import { createWorkerRpcHandler } from './handler'
import { createWorkerRouter } from './router'

const tempDirectories: string[] = []

afterEach(() => {
  for (const directory of tempDirectories.splice(0)) {
    rmSync(directory, { recursive: true, force: true })
  }
})

function createFixture(withAel: boolean): string {
  const directory = realpathSync(mkdtempSync(join(tmpdir(), 'archadia-ael-status-')))
  tempDirectories.push(directory)
  if (withAel) {
    mkdirSync(join(directory, '.ael'))
  }
  return directory
}

function execution(ok: boolean): AelExecutionResult {
  return {
    exitCode: ok ? 0 : 1,
    signal: null,
    status: ok ? 'success' : 'failure',
    timedOut: false,
    ok,
    stdout: '{}',
    stderr: '',
    durationMs: 1,
  }
}

function stubRunner(diagnostics: readonly unknown[]): AelRunner {
  return {
    run: () => Promise.resolve(execution(true)),
    version: () => Promise.resolve('0.3.0'),
    runJson: <T>() =>
      Promise.resolve({
        ...execution(diagnostics.length === 0),
        data: { diagnostics } as T,
      }) as Promise<AelJsonResult<T>>,
  }
}

describe('worker AEL status check', () => {
  it('reports a clean fixture as valid with zero violations', async () => {
    const { port1: serverPort, port2: clientPort } = new MessageChannel()
    const handler = createWorkerRpcHandler(createWorkerRouter({ aelRunner: stubRunner([]) }))
    handler.upgrade(serverPort)
    serverPort.start()
    const link = new RPCLink({ port: clientPort })
    const client = createORPCClient<WorkerRpcClient>(link)
    clientPort.start()

    try {
      await expect(client.ael.check({ rootPath: createFixture(true) })).resolves.toEqual({
        status: 'valid',
        violationCount: 0,
        aelVersion: '0.3.0',
        supportedVersion: '0.3.0',
        errorCode: null,
        errorMessage: null,
      })
    } finally {
      serverPort.close()
      clientPort.close()
    }
  })

  it('reports a violation fixture with the violation count', async () => {
    const { port1: serverPort, port2: clientPort } = new MessageChannel()
    const diagnostics = [
      {
        severity: 'error',
        rule: 'arch/forbidden-dep',
        message: 'Renderer imports Main',
      },
      {
        severity: 'warning',
        rule: 'bind/broken-anchor',
        message: 'Anchor matched no files',
      },
    ]
    const handler = createWorkerRpcHandler(
      createWorkerRouter({ aelRunner: stubRunner(diagnostics) }),
    )
    handler.upgrade(serverPort)
    serverPort.start()
    const link = new RPCLink({ port: clientPort })
    const client = createORPCClient<WorkerRpcClient>(link)
    clientPort.start()

    try {
      await expect(client.ael.check({ rootPath: createFixture(true) })).resolves.toMatchObject({
        status: 'violations',
        violationCount: 2,
        aelVersion: '0.3.0',
        errorCode: null,
      })
    } finally {
      serverPort.close()
      clientPort.close()
    }
  })

  it('reports no-spec, unsupported versions, and CLI failures without running check', async () => {
    const version = vi.fn(async () => '0.4.0')
    const runJson = vi.fn(() => Promise.reject(new Error('should not run')))
    const { port1: serverPort, port2: clientPort } = new MessageChannel()
    const handler = createWorkerRpcHandler(
      createWorkerRouter({
        aelRunner: {
          run: () => Promise.resolve(execution(true)),
          version,
          runJson,
        },
      }),
    )
    handler.upgrade(serverPort)
    serverPort.start()
    const link = new RPCLink({ port: clientPort })
    const client = createORPCClient<WorkerRpcClient>(link)
    clientPort.start()

    try {
      await expect(client.ael.check({ rootPath: createFixture(false) })).resolves.toMatchObject({
        status: 'no-spec',
        violationCount: 0,
      })
      expect(version).not.toHaveBeenCalled()

      await expect(client.ael.check({ rootPath: createFixture(true) })).resolves.toMatchObject({
        status: 'unsupported-version',
        aelVersion: '0.4.0',
        violationCount: 0,
      })
      expect(runJson).not.toHaveBeenCalled()
    } finally {
      serverPort.close()
      clientPort.close()
    }

    const failing = createWorkerRpcHandler(
      createWorkerRouter({
        aelRunner: {
          run: () => Promise.resolve(execution(true)),
          version: () => Promise.resolve('0.3.0'),
          runJson: () =>
            Promise.reject(
              new AelRunnerError('AEL_EXIT_CODE', 'The AEL CLI command exited with failure', {
                exitCode: 1,
                status: 'failure',
              }),
            ),
        },
      }),
    )
    const failingPorts = new MessageChannel()
    failing.upgrade(failingPorts.port1)
    failingPorts.port1.start()
    const failingClient = createORPCClient<WorkerRpcClient>(
      new RPCLink({ port: failingPorts.port2 }),
    )
    failingPorts.port2.start()
    try {
      await expect(
        failingClient.ael.check({ rootPath: createFixture(true) }),
      ).resolves.toMatchObject({
        status: 'cli-error',
        errorCode: 'AEL_EXIT_CODE',
        violationCount: 0,
      })
    } finally {
      failingPorts.port1.close()
      failingPorts.port2.close()
    }
  })
})
