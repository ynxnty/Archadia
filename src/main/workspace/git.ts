import { execFile } from 'node:child_process'
import { realpath, stat } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'
import { NotAGitRepositoryError } from './errors'

export interface ResolvedRepositoryRoot {
  root: string
  normalized: boolean
}

function expandHomePath(value: string): string {
  if (value === '~') {
    return homedir()
  }
  if (value.startsWith('~/') || value.startsWith('~\\')) {
    return join(homedir(), value.slice(2))
  }
  return value
}

function runGit(args: string[]): Promise<string> {
  return new Promise((resolveOutput, reject) => {
    execFile(
      'git',
      args,
      { encoding: 'utf8', windowsHide: true, maxBuffer: 1024 * 1024 },
      (error, stdout) => {
        if (error) {
          reject(error)
          return
        }
        resolveOutput(stdout)
      },
    )
  })
}

function isMissingExecutableError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: unknown }).code === 'ENOENT'
  )
}

export async function resolveRepositoryRoot(inputPath: string): Promise<ResolvedRepositoryRoot> {
  const resolvedInput = resolve(expandHomePath(inputPath))

  let inputRealPath: string
  try {
    inputRealPath = await realpath(resolvedInput)
  } catch {
    throw new NotAGitRepositoryError('path-not-found')
  }

  let inputStats: Awaited<ReturnType<typeof stat>>
  try {
    inputStats = await stat(inputRealPath)
  } catch {
    throw new NotAGitRepositoryError('path-not-found')
  }
  if (!inputStats.isDirectory()) {
    throw new NotAGitRepositoryError('not-a-directory')
  }

  let output: string
  try {
    output = await runGit(['-C', inputRealPath, 'rev-parse', '--show-toplevel'])
  } catch (error) {
    if (isMissingExecutableError(error)) {
      throw new NotAGitRepositoryError('git-unavailable')
    }
    throw new NotAGitRepositoryError('not-a-git-repository')
  }

  const reportedRoot = output.trim()
  if (!reportedRoot) {
    throw new NotAGitRepositoryError('not-a-git-repository')
  }

  let root: string
  try {
    root = await realpath(reportedRoot)
  } catch {
    throw new NotAGitRepositoryError('not-a-git-repository')
  }

  return {
    root,
    normalized: inputRealPath !== root,
  }
}

export async function readOriginUrl(root: string): Promise<string | null> {
  try {
    const output = await runGit(['-C', root, 'config', '--get', 'remote.origin.url'])
    const originUrl = output.trim()
    return originUrl.length > 0 ? originUrl : null
  } catch {
    return null
  }
}
