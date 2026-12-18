import { describe, expect, it, vi } from 'vitest'
import { getGhCliToken, probeGhCli } from './token'

const BASE_OPTIONS = {
  platform: 'linux' as const,
  env: { PATH: '/tools' },
  homeDirectory: '/home/alice',
  isExecutableFile: async (filePath: string) => filePath === '/tools/gh',
}

describe('gh CLI token probe', () => {
  it('reads the token on demand with the github.com hostname flag', async () => {
    const runCommand = vi.fn(async () => ' gh_cli_secret_token \n')

    const result = await probeGhCli({ ...BASE_OPTIONS, runCommand })

    expect(result).toEqual({
      available: true,
      authenticated: true,
      token: 'gh_cli_secret_token',
    })
    expect(runCommand).toHaveBeenCalledTimes(1)
    expect(runCommand).toHaveBeenCalledWith('/tools/gh', [
      'auth',
      'token',
      '--hostname',
      'github.com',
    ])
  })

  it('reports gh as unavailable when the executable cannot be found', async () => {
    const runCommand = vi.fn(async () => 'should-not-run')

    const result = await probeGhCli({
      ...BASE_OPTIONS,
      isExecutableFile: async () => false,
      runCommand,
    })

    expect(result).toEqual({ available: false, authenticated: false, token: null })
    expect(runCommand).not.toHaveBeenCalled()
  })

  it('reports gh as available but unauthenticated when the command fails', async () => {
    const runCommand = vi.fn(async () => {
      throw new Error('not logged in')
    })

    const result = await probeGhCli({ ...BASE_OPTIONS, runCommand })

    expect(result).toEqual({ available: true, authenticated: false, token: null })
  })

  it('treats empty or whitespace-containing stdout as unauthenticated', async () => {
    const emptyResult = await probeGhCli({ ...BASE_OPTIONS, runCommand: async () => '  \n' })
    const malformedResult = await probeGhCli({
      ...BASE_OPTIONS,
      runCommand: async () => 'token with spaces',
    })

    expect(emptyResult).toEqual({ available: true, authenticated: false, token: null })
    expect(malformedResult).toEqual({ available: true, authenticated: false, token: null })
  })

  it('returns the token or null from the convenience helper', async () => {
    await expect(
      getGhCliToken({ ...BASE_OPTIONS, runCommand: async () => 'gh_token_123' }),
    ).resolves.toBe('gh_token_123')
    await expect(
      getGhCliToken({
        ...BASE_OPTIONS,
        runCommand: async () => {
          throw new Error('not logged in')
        },
      }),
    ).resolves.toBeNull()
  })
})
