import { mkdtempSync, realpathSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { type ElectronApplication, _electron as electron } from '@playwright/test'

const projectRoot = resolve(__dirname, '..', '..')

export interface LaunchArchadiaOptions {
  env?: Record<string, string | undefined>
  args?: string[]
  userDataDir?: string
}

export interface RunningArchadia {
  readonly application: ElectronApplication
  readonly userDataDir: string
  close: () => Promise<void>
}

function createEnvironment(overrides: Record<string, string | undefined>): Record<string, string> {
  const environment: Record<string, string> = {}
  for (const [key, value] of Object.entries({ ...process.env, ...overrides })) {
    if (value !== undefined) {
      environment[key] = value
    }
  }
  return environment
}

export async function launchArchadia(
  options: LaunchArchadiaOptions = {},
): Promise<RunningArchadia> {
  const ownsUserDataDir = options.userDataDir === undefined
  // Use the OS realpath so Windows 8.3 short paths match the paths normalized by the app.
  const userDataDir =
    options.userDataDir ??
    realpathSync.native(mkdtempSync(join(tmpdir(), 'archadia-e2e-user-data-')))
  const env = createEnvironment(options.env ?? {})

  let application: ElectronApplication
  try {
    application = await electron.launch({
      args: [projectRoot, `--user-data-dir=${userDataDir}`, ...(options.args ?? [])],
      cwd: projectRoot,
      env,
      timeout: 30_000,
    })
  } catch (error) {
    if (ownsUserDataDir) {
      rmSync(userDataDir, { recursive: true, force: true })
    }
    throw error
  }

  let closed = false

  return {
    application,
    userDataDir,
    close: async () => {
      if (closed) {
        return
      }
      closed = true
      try {
        await application.close()
      } finally {
        if (ownsUserDataDir) {
          rmSync(userDataDir, { recursive: true, force: true })
        }
      }
    },
  }
}
