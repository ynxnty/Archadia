import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import Ajv2020 from 'ajv/dist/2020'
import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { createAelRunner, resolveAelBinaryPath } from './index'

interface AelLockfile {
  readonly version: string
}

type JsonSchema = Record<string, unknown>

const repoRoot = resolve(import.meta.dirname, '../../..')
const lockfile = JSON.parse(readFileSync(resolve(repoRoot, 'ael.lock.json'), 'utf8')) as AelLockfile
const savedSchemas = JSON.parse(
  readFileSync(resolve(repoRoot, 'src/shared-contracts/schemas/ael/json-schema.json'), 'utf8'),
) as Record<string, JsonSchema>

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

function createContractRunner() {
  return createAelRunner({
    binaryPath: resolveContractBinary(),
    defaultTimeoutMs: 60_000,
  })
}

function createValidator(schemaName: string) {
  const schema = savedSchemas[schemaName]
  if (!schema) {
    throw new Error(`Missing saved AEL JSON Schema: ${schemaName}`)
  }
  const ajv = new Ajv2020({ strict: false, allErrors: true })
  return { ajv, validate: ajv.compile(schema) }
}

describe('bundled AEL CLI contract', () => {
  it('reports the AEL version pinned in ael.lock.json', async () => {
    const runner = createContractRunner()

    await expect(runner.version({ cwd: repoRoot })).resolves.toBe(lockfile.version)
  }, 30_000)

  it('matches the saved ael dev json-schema --all output', async () => {
    const runner = createContractRunner()

    const result = await runner.runJson(['dev', 'json-schema', '--all', '--pretty'], z.unknown(), {
      cwd: repoRoot,
    })

    expect(result.status).toBe('success')
    expect(result.data).toEqual(savedSchemas)
  }, 30_000)

  it.each([
    ['ael map --json', ['map', '--json'], 'MapReport'],
    ['ael inspect --all --json', ['inspect', '--all', '--json'], 'ShowReport'],
    ['ael check --json', ['check', '--json'], 'CheckReport'],
  ] as const)(
    'validates %s output against the saved %s JSON Schema',
    async (_label, args, schemaName) => {
      const runner = createContractRunner()
      const { validate } = createValidator(schemaName)

      const result = await runner.runJson(args, z.unknown(), { cwd: repoRoot })
      const valid = validate(result.data)

      expect(validate.errors).toBeNull()
      expect(valid).toBe(true)
      if (schemaName === 'CheckReport') {
        expect(['success', 'failure', 'spec-readonly']).toContain(result.status)
      } else {
        expect(result.status).toBe('success')
      }
    },
    30_000,
  )
})
