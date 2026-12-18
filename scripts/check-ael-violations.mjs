import { spawnSync } from 'node:child_process'
import {
  cpSync,
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const casesRoot = join(repoRoot, 'test', 'ael-violations')

const EXCLUDED_TOP_LEVEL = new Set([
  '.git',
  'node_modules',
  'out',
  'dist',
  'resources',
  'coverage',
  'test-results',
  'playwright-report',
  'pnpm-lock.yaml',
])

function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    encoding: 'utf8',
    maxBuffer: 20 * 1024 * 1024,
    ...options,
  })
  if (result.error) {
    throw new Error(`Failed to run \`${command}\`: ${result.error.message}`)
  }
  return result
}

function shouldCopy(source) {
  const rel = relative(repoRoot, source)
  if (!rel) {
    return true
  }
  const parts = rel.split(sep)
  if (parts[0] === '.ael' && parts[1] === '.gen') {
    return false
  }
  if (EXCLUDED_TOP_LEVEL.has(parts[0])) {
    return false
  }
  return !parts.includes('.DS_Store')
}

function createFixtureRepository(tempRoot) {
  const workDir = join(tempRoot, 'repo')
  cpSync(repoRoot, workDir, { recursive: true, filter: shouldCopy })

  const git = (args) => {
    const result = run('git', args, { cwd: workDir })
    if (result.status !== 0) {
      throw new Error(`\`git ${args.join(' ')}\` failed:\n${result.stderr || result.stdout}`)
    }
  }

  git(['init', '-q'])
  git(['add', '-A'])
  git([
    '-c',
    'user.name=AEL Violation Regression',
    '-c',
    'user.email=ael-regression@example.invalid',
    '-c',
    'commit.gpgsign=false',
    'commit',
    '-q',
    '--no-verify',
    '-m',
    'baseline',
  ])

  return workDir
}

function applyPatch(workDir, patchPath) {
  const result = run('git', ['apply', '--whitespace=nowarn', '-'], {
    cwd: workDir,
    input: readFileSync(patchPath, 'utf8'),
  })
  if (result.status !== 0) {
    throw new Error(`Failed to apply ${basename(patchPath)}:\n${result.stderr || result.stdout}`)
  }
}

function uniqueSorted(values) {
  return [...new Set(values)].sort()
}

function runAelCheck(workDir) {
  const result = run('ael', ['check', '--json', '--no-daemon'], { cwd: workDir })
  let report
  try {
    report = JSON.parse(result.stdout)
  } catch {
    throw new Error(
      `\`ael check --json\` did not return JSON (exit ${result.status}).\nstdout:\n${result.stdout}\nstderr:\n${result.stderr}`,
    )
  }
  const diagnostics = Array.isArray(report.diagnostics) ? report.diagnostics : []
  return {
    exitCode: result.status,
    rules: uniqueSorted(diagnostics.map((diagnostic) => diagnostic.rule).filter(Boolean)),
    details: diagnostics.map(
      (diagnostic) => `[${diagnostic.severity}] ${diagnostic.rule}: ${diagnostic.message}`,
    ),
    stdout: result.stdout,
    stderr: result.stderr,
  }
}

function runSteiger(workDir) {
  const result = run(
    process.execPath,
    [join(repoRoot, 'scripts', 'run-steiger.mjs'), join(workDir, 'src', 'renderer')],
    { cwd: workDir },
  )
  const output = `${result.stderr}\n${result.stdout}`
  const rules = uniqueSorted(
    [...output.matchAll(/^\[(?:error|warning)\] ([^\s]+)/gm)].map((match) => match[1]),
  )
  return {
    exitCode: result.status,
    rules,
    details: output
      .split('\n')
      .filter((line) => line.startsWith('[error]') || line.startsWith('[warning]')),
    stdout: result.stdout,
    stderr: result.stderr,
  }
}

function runToolCheck(workDir, expected) {
  switch (expected.tool) {
    case 'ael':
      return runAelCheck(workDir)
    case 'steiger':
      return runSteiger(workDir)
    default:
      throw new Error(`Unknown check tool: ${expected.tool}`)
  }
}

function checkCase(caseName) {
  const caseDir = join(casesRoot, caseName)
  const patchPath = join(caseDir, 'violation.patch')
  const expectedPath = join(caseDir, 'expected.json')
  if (!existsSync(patchPath) || !existsSync(expectedPath)) {
    throw new Error(`Missing violation.patch or expected.json in ${caseName}`)
  }

  const expected = JSON.parse(readFileSync(expectedPath, 'utf8'))
  if (!Array.isArray(expected.checks) || expected.checks.length === 0) {
    throw new Error(`expected.json in ${caseName} must contain a non-empty checks array`)
  }

  const tempRoot = realpathSync(mkdtempSync(join(tmpdir(), 'ael-violations-')))
  try {
    const workDir = createFixtureRepository(tempRoot)
    applyPatch(workDir, patchPath)

    const failures = []
    for (const check of expected.checks) {
      const actual = runToolCheck(workDir, check)
      const expectedRules = uniqueSorted(check.rules ?? [])
      if (actual.exitCode !== check.exitCode) {
        failures.push(
          `${check.tool}: expected exit code ${check.exitCode}, got ${actual.exitCode}` +
            (actual.details.length > 0 ? `\n${actual.details.join('\n')}` : ''),
        )
      }
      if (JSON.stringify(actual.rules) !== JSON.stringify(expectedRules)) {
        failures.push(
          `${check.tool}: expected rules ${JSON.stringify(expectedRules)}, got ${JSON.stringify(actual.rules)}` +
            (actual.details.length > 0 ? `\n${actual.details.join('\n')}` : ''),
        )
      }
    }

    return failures
  } finally {
    rmSync(tempRoot, { recursive: true, force: true })
  }
}

if (!existsSync(casesRoot)) {
  console.error(`Cases directory not found: ${casesRoot}`)
  process.exit(1)
}

const allCases = readdirSync(casesRoot, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort()
const filters = process.argv.slice(2)

if (filters.length > 0) {
  const unknown = filters.filter((name) => !allCases.includes(name))
  if (unknown.length > 0) {
    console.error(`Unknown case(s): ${unknown.join(', ')}`)
    process.exit(1)
  }
}

const selectedCases = filters.length > 0 ? filters : allCases
let failed = 0

for (const caseName of selectedCases) {
  try {
    const failures = checkCase(caseName)
    if (failures.length === 0) {
      console.log(`✔ ${caseName}`)
    } else {
      failed += 1
      console.error(`✘ ${caseName}`)
      for (const failure of failures) {
        console.error(`  ${failure.replaceAll('\n', '\n  ')}`)
      }
    }
  } catch (error) {
    failed += 1
    console.error(`✘ ${caseName}`)
    console.error(`  ${error instanceof Error ? error.message : String(error)}`)
  }
}

console.log(`\nAEL violation cases: ${selectedCases.length - failed} passed, ${failed} failed`)
if (failed > 0) {
  process.exit(1)
}
