import { realpath, stat } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'
import { NotAGitRepositoryError } from './errors'
import { isGitExitCode, runReadOnlyGit } from './read-only-git'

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
    output = await runReadOnlyGit(['rev-parse', '--show-toplevel'], { cwd: inputRealPath })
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
    const output = await runReadOnlyGit(['config', '--get', 'remote.origin.url'], { cwd: root })
    const originUrl = output.trim()
    return originUrl.length > 0 ? originUrl : null
  } catch {
    return null
  }
}

export async function readCurrentBranch(root: string): Promise<string | null> {
  try {
    const output = await runReadOnlyGit(['symbolic-ref', '--quiet', '--short', 'HEAD'], {
      cwd: root,
    })
    const branch = output.trim()
    return branch.length > 0 ? branch : null
  } catch (error) {
    if (isGitExitCode(error, 1)) {
      return null
    }
    throw error
  }
}
