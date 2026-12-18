import { execFileSync } from 'node:child_process'
import { mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { readCurrentBranch, resolveRepositoryRoot } from './git'
import { GitReadOnlyViolationError, isReadOnlyGitCommand, runReadOnlyGit } from './read-only-git'

const tempDirectories: string[] = []

afterEach(() => {
  for (const directory of tempDirectories.splice(0)) {
    rmSync(directory, { recursive: true, force: true })
  }
})

function createGitRepository(): string {
  const directory = mkdtempSync(join(tmpdir(), 'archadia-git-readonly-'))
  tempDirectories.push(directory)
  execFileSync('git', ['init', '-q', directory])
  execFileSync('git', ['-C', directory, 'symbolic-ref', 'HEAD', 'refs/heads/feature/read-only'])
  return realpathSync(directory)
}

function gitStatus(repository: string): string {
  return execFileSync('git', ['-C', repository, 'status', '--porcelain'], {
    encoding: 'utf8',
  })
}

describe('read-only Git wrapper', () => {
  it.each([
    ['add', '.'],
    ['commit', '-m', 'change'],
    ['checkout', 'main'],
    ['switch', 'main'],
    ['merge', 'other'],
    ['rebase', 'main'],
    ['reset', '--hard'],
    ['clean', '-fd'],
    ['fetch', 'origin'],
    ['pull'],
    ['push', 'origin', 'main'],
    ['branch', '-D', 'main'],
    ['tag', 'release'],
    ['stash'],
    ['config', 'user.name', 'Archadia'],
    ['config', '--unset', 'user.name'],
    ['symbolic-ref', 'HEAD', 'refs/heads/other'],
    ['symbolic-ref', '--delete', 'HEAD'],
    ['diff', '--output=patch.diff'],
  ])('rejects write-capable command git %s %s', (...args) => {
    expect(isReadOnlyGitCommand(args)).toBe(false)
  })

  it('rejects running a write command without touching the workspace', async () => {
    const repository = createGitRepository()
    writeFileSync(join(repository, 'note.txt'), 'hello\n')
    const before = gitStatus(repository)

    await expect(runReadOnlyGit(['add', '.'], { cwd: repository })).rejects.toBeInstanceOf(
      GitReadOnlyViolationError,
    )
    await expect(
      runReadOnlyGit(['config', 'user.name', 'Archadia'], { cwd: repository }),
    ).rejects.toBeInstanceOf(GitReadOnlyViolationError)

    expect(gitStatus(repository)).toBe(before)
    expect(gitStatus(repository)).toBe('?? note.txt\n')
  })

  it('allows read-only commands and leaves the working tree unchanged', async () => {
    const repository = createGitRepository()
    writeFileSync(join(repository, 'note.txt'), 'hello\n')
    const before = gitStatus(repository)

    await expect(
      runReadOnlyGit(['rev-parse', '--show-toplevel'], { cwd: repository }),
    ).resolves.toBe(`${repository}\n`)
    await expect(runReadOnlyGit(['status', '--porcelain'], { cwd: repository })).resolves.toBe(
      '?? note.txt\n',
    )
    await expect(
      runReadOnlyGit(['symbolic-ref', '--quiet', '--short', 'HEAD'], { cwd: repository }),
    ).resolves.toBe('feature/read-only\n')

    expect(gitStatus(repository)).toBe(before)
  })

  it('resolves the repository root and current branch through the wrapper', async () => {
    const repository = createGitRepository()

    const resolved = await resolveRepositoryRoot(repository)
    expect(resolved).toEqual({ root: repository, normalized: false })
    await expect(readCurrentBranch(repository)).resolves.toBe('feature/read-only')
  })

  it('returns null for a detached HEAD', async () => {
    const repository = createGitRepository()
    execFileSync(
      'git',
      [
        '-C',
        repository,
        '-c',
        'user.name=Archadia',
        '-c',
        'user.email=archadia@example.com',
        'commit',
        '--allow-empty',
        '-m',
        'init',
      ],
      { encoding: 'utf8' },
    )
    execFileSync('git', ['-C', repository, 'checkout', '--detach', '-q'])

    await expect(readCurrentBranch(repository)).resolves.toBeNull()
  })
})
