import { chmodSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { z } from 'zod'
import { AelRunnerError } from './errors'
import { createAelRunner, isAllowedAelCommand } from './runner'

const tempDirectories: string[] = []
const isWindows = process.platform === 'win32'

afterEach(() => {
  for (const directory of tempDirectories.splice(0)) {
    rmSync(directory, { recursive: true, force: true })
  }
})

function createFakeAelBinary(versionOutput = 'ael 0.3.0'): string {
  const directory = realpathSync(mkdtempSync(join(tmpdir(), 'archadia-fake-ael-')))
  tempDirectories.push(directory)
  const binaryPath = join(directory, 'ael')
  const script = `#!/usr/bin/env node
const args = process.argv.slice(2)
if (args[0] === '--version') {
  console.log(${JSON.stringify(versionOutput)})
  process.exit(0)
}
const scenario = args[1] ?? 'ok'
if (scenario === 'hang') {
  setInterval(() => {}, 1000)
  return
}
if (scenario.startsWith('exit-')) {
  const code = Number(scenario.slice('exit-'.length))
  if (args.includes('--json')) {
    console.log(JSON.stringify({ status: 'fake', code }))
  }
  process.exit(code)
}
if (scenario === 'json') {
  console.log(JSON.stringify({ value: 42 }))
  process.exit(0)
}
if (scenario === 'no-daemon') {
  console.log(JSON.stringify({ noDaemon: args.includes('--no-daemon') }))
  process.exit(0)
}
if (scenario === 'invalid-json') {
  console.log('not json')
  process.exit(0)
}
if (scenario === 'wrong-shape') {
  console.log(JSON.stringify({ value: 'no' }))
  process.exit(0)
}
process.exit(0)
`
  writeFileSync(binaryPath, script, 'utf8')
  chmodSync(binaryPath, 0o755)
  return binaryPath
}

describe.skipIf(isWindows)('AEL runner', () => {
  it('accepts only read-only commands', async () => {
    expect(isAllowedAelCommand(['--version'])).toBe(true)
    expect(isAllowedAelCommand(['map', '--json'])).toBe(true)
    expect(isAllowedAelCommand(['inspect', '--all', '--json'])).toBe(true)
    expect(isAllowedAelCommand(['check', '--json'])).toBe(true)
    expect(isAllowedAelCommand(['dev', 'json-schema', '--all'])).toBe(true)

    expect(isAllowedAelCommand([])).toBe(false)
    expect(isAllowedAelCommand(['pin'])).toBe(false)
    expect(isAllowedAelCommand(['setup'])).toBe(false)
    expect(isAllowedAelCommand(['dev', 'serve'])).toBe(false)
    expect(isAllowedAelCommand(['diff'])).toBe(false)
    expect(isAllowedAelCommand(['--version', '--extra'])).toBe(false)

    const runner = createAelRunner({ binaryPath: createFakeAelBinary() })
    await expect(runner.run(['pin'])).rejects.toMatchObject({
      code: 'AEL_DISALLOWED_COMMAND',
    })
  })

  it('interprets each documented exit code', async () => {
    const runner = createAelRunner({ binaryPath: createFakeAelBinary() })

    const expected = [
      [0, 'success'],
      [1, 'failure'],
      [2, 'usage-error'],
      [3, 'spec-readonly'],
      [70, 'internal-error'],
    ] as const

    for (const [exitCode, status] of expected) {
      const result = await runner.run(['map', `exit-${exitCode}`])
      expect(result).toMatchObject({
        exitCode,
        status,
        timedOut: false,
        ok: exitCode === 0,
      })
    }
  })

  it('kills long-running commands after the timeout', async () => {
    const runner = createAelRunner({ binaryPath: createFakeAelBinary(), defaultTimeoutMs: 100 })

    const result = await runner.run(['map', 'hang'])

    expect(result).toMatchObject({
      status: 'timeout',
      timedOut: true,
      ok: false,
    })
    expect(result.durationMs).toBeGreaterThanOrEqual(50)
  })

  it('runs commands with --no-daemon and ingests validated JSON', async () => {
    const runner = createAelRunner({ binaryPath: createFakeAelBinary() })
    const schema = z.strictObject({ value: z.literal(42) })

    const json = await runner.runJson(['map', 'json'], schema)

    expect(json).toMatchObject({
      status: 'success',
      ok: true,
      data: { value: 42 },
    })
    expect(json.stdout).toContain('42')

    const noDaemon = await runner.runJson(
      ['map', 'no-daemon'],
      z.strictObject({ noDaemon: z.literal(true) }),
    )
    expect(noDaemon.data.noDaemon).toBe(true)
  })

  it('returns JSON reports for check failures while preserving the exit status', async () => {
    const runner = createAelRunner({ binaryPath: createFakeAelBinary() })
    const schema = z.strictObject({ status: z.literal('fake'), code: z.number() })

    const result = await runner.runJson(['check', 'exit-1', '--json'], schema)

    expect(result).toMatchObject({
      exitCode: 1,
      status: 'failure',
      ok: false,
      data: { status: 'fake', code: 1 },
    })
  })

  it('reports invalid JSON, schema mismatches, and non-zero exits without JSON', async () => {
    const runner = createAelRunner({ binaryPath: createFakeAelBinary() })
    const schema = z.strictObject({ value: z.literal(42) })

    await expect(runner.runJson(['map', 'invalid-json'], schema)).rejects.toMatchObject({
      code: 'AEL_INVALID_JSON',
    })
    await expect(runner.runJson(['map', 'wrong-shape'], schema)).rejects.toMatchObject({
      code: 'AEL_INVALID_OUTPUT',
    })
    await expect(runner.runJson(['map', 'exit-2'], schema)).rejects.toMatchObject({
      code: 'AEL_EXIT_CODE',
      details: { exitCode: 2, status: 'usage-error' },
    })
    await expect(runner.runJson(['map', 'hang'], schema, { timeoutMs: 100 })).rejects.toMatchObject(
      {
        code: 'AEL_TIMEOUT',
      },
    )
  })

  it('parses the version output and rejects malformed version output', async () => {
    const runner = createAelRunner({ binaryPath: createFakeAelBinary() })

    await expect(runner.version()).resolves.toBe('0.3.0')
    await expect(runner.run(['--version'])).resolves.toMatchObject({ stdout: 'ael 0.3.0\n' })

    const malformedRunner = createAelRunner({ binaryPath: createFakeAelBinary('ael unknown') })
    await expect(malformedRunner.version()).rejects.toMatchObject({
      code: 'AEL_INVALID_OUTPUT',
    })
  })

  it('rejects with a typed error when the binary cannot be spawned', async () => {
    const runner = createAelRunner({ binaryPath: '/nonexistent/archadia/ael' })

    const error = await runner.run(['--version']).catch((caught: unknown) => caught)

    expect(error).toBeInstanceOf(AelRunnerError)
    expect(error).toMatchObject({ code: 'AEL_SPAWN_FAILED' })
  })
})
