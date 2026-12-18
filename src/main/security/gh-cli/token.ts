import { execFile } from 'node:child_process'
import { findGhExecutable, type GhCliLocatorOptions } from './locator'

const GITHUB_HOSTNAME = 'github.com'
const GH_TOKEN_TIMEOUT_MS = 10_000
const GH_TOKEN_MAX_BUFFER = 1024 * 1024

export interface GhCliProbe {
  available: boolean
  authenticated: boolean
  token: string | null
}

export interface GhCliTokenOptions extends GhCliLocatorOptions {
  runCommand?: (executablePath: string, args: string[]) => Promise<string>
}

function defaultRunGhCommand(executablePath: string, args: string[]): Promise<string> {
  return new Promise((resolve, reject) => {
    execFile(
      executablePath,
      args,
      {
        encoding: 'utf8',
        windowsHide: true,
        timeout: GH_TOKEN_TIMEOUT_MS,
        maxBuffer: GH_TOKEN_MAX_BUFFER,
      },
      (error, stdout) => {
        if (error) {
          reject(new Error('Failed to read the gh CLI token'))
          return
        }
        resolve(stdout)
      },
    )
  })
}

export async function probeGhCli(options: GhCliTokenOptions = {}): Promise<GhCliProbe> {
  const executablePath = await findGhExecutable(options)
  if (!executablePath) {
    return { available: false, authenticated: false, token: null }
  }

  const runCommand = options.runCommand ?? defaultRunGhCommand

  try {
    const stdout = await runCommand(executablePath, [
      'auth',
      'token',
      '--hostname',
      GITHUB_HOSTNAME,
    ])
    const token = stdout.trim()
    if (token.length === 0 || /\s/.test(token)) {
      return { available: true, authenticated: false, token: null }
    }
    return { available: true, authenticated: true, token }
  } catch {
    return { available: true, authenticated: false, token: null }
  }
}

export async function getGhCliToken(options: GhCliTokenOptions = {}): Promise<string | null> {
  const probe = await probeGhCli(options)
  return probe.token
}
