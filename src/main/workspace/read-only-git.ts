import { execFile } from 'node:child_process'

export class GitReadOnlyViolationError extends Error {
  readonly command: readonly string[]

  constructor(command: readonly string[]) {
    super(`Refusing to run a Git command that may modify the workspace: git ${command.join(' ')}`)
    this.name = 'GitReadOnlyViolationError'
    this.command = [...command]
  }
}

const READ_ONLY_SUBCOMMANDS = new Set([
  'blame',
  'cat-file',
  'config',
  'describe',
  'diff',
  'for-each-ref',
  'grep',
  'log',
  'ls-files',
  'ls-tree',
  'merge-base',
  'name-rev',
  'rev-list',
  'rev-parse',
  'show',
  'show-ref',
  'status',
  'symbolic-ref',
])

const CONFIG_READ_FLAGS = new Set(['--get', '--get-all', '--get-regexp', '--list', '-l'])
const SYMBOLIC_REF_READ_FLAGS = new Set(['--short', '--quiet', '-q'])

const FORBIDDEN_FLAGS = new Set(['--output', '--ext-diff', '--textconv'])

function isForbiddenFlag(argument: string): boolean {
  if (FORBIDDEN_FLAGS.has(argument)) {
    return true
  }
  return argument.startsWith('--output=')
}

function isValidConfigCommand(rest: readonly string[]): boolean {
  const mode = rest[0]
  if (!mode || !CONFIG_READ_FLAGS.has(mode)) {
    return false
  }
  return !rest.some(isForbiddenFlag)
}

function isValidSymbolicRefCommand(rest: readonly string[]): boolean {
  let positionalCount = 0
  for (const argument of rest) {
    if (argument.startsWith('-')) {
      if (!SYMBOLIC_REF_READ_FLAGS.has(argument)) {
        return false
      }
      continue
    }
    positionalCount += 1
  }
  return positionalCount === 1
}

export function isReadOnlyGitCommand(args: readonly string[]): boolean {
  if (args.length === 0) {
    return false
  }

  const [subcommand, ...rest] = args
  if (!subcommand || !READ_ONLY_SUBCOMMANDS.has(subcommand)) {
    return false
  }
  if (rest.some(isForbiddenFlag)) {
    return false
  }

  if (subcommand === 'config') {
    return isValidConfigCommand(rest)
  }
  if (subcommand === 'symbolic-ref') {
    return isValidSymbolicRefCommand(rest)
  }

  return true
}

export function assertReadOnlyGitCommand(args: readonly string[]): void {
  if (!isReadOnlyGitCommand(args)) {
    throw new GitReadOnlyViolationError(args)
  }
}

export interface ReadOnlyGitOptions {
  readonly cwd?: string
}

export async function runReadOnlyGit(
  args: readonly string[],
  options: ReadOnlyGitOptions = {},
): Promise<string> {
  assertReadOnlyGitCommand(args)

  const fullArgs = options.cwd ? ['-C', options.cwd, ...args] : [...args]
  return new Promise((resolve, reject) => {
    execFile(
      'git',
      fullArgs,
      { encoding: 'utf8', windowsHide: true, maxBuffer: 4 * 1024 * 1024 },
      (error, stdout) => {
        if (error) {
          reject(error)
          return
        }
        resolve(stdout)
      },
    )
  })
}

export function isGitExitCode(error: unknown, exitCode: number): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: unknown }).code === exitCode
  )
}
