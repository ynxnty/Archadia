export const GITHUB_SYNC_ALL_INTERVAL_MS = 10 * 60 * 1000
export const GITHUB_SYNC_ACTIVE_INTERVAL_MS = 60 * 1000

export interface GithubSyncScheduler {
  setActiveWorkspace: (workspaceId: string | null) => void
  stop: () => void
}

export interface GithubSyncSchedulerDependencies {
  syncAll: () => Promise<unknown>
  syncWorkspace: (workspaceId: string) => Promise<unknown>
  allIntervalMs?: number | undefined
  activeIntervalMs?: number | undefined
}

export function startGithubSyncScheduler(
  dependencies: GithubSyncSchedulerDependencies,
): GithubSyncScheduler {
  const allIntervalMs = dependencies.allIntervalMs ?? GITHUB_SYNC_ALL_INTERVAL_MS
  const activeIntervalMs = dependencies.activeIntervalMs ?? GITHUB_SYNC_ACTIVE_INTERVAL_MS
  let stopped = false
  let activeWorkspaceId: string | null = null
  let allInFlight = false
  let activeInFlight = false

  const runAll = () => {
    if (stopped || allInFlight) {
      return
    }
    allInFlight = true
    void dependencies
      .syncAll()
      .catch(() => {
        // Background sync failures must never surface as unhandled rejections.
      })
      .finally(() => {
        allInFlight = false
      })
  }

  const runActive = () => {
    if (stopped || activeInFlight || activeWorkspaceId === null) {
      return
    }
    const workspaceId = activeWorkspaceId
    activeInFlight = true
    void dependencies
      .syncWorkspace(workspaceId)
      .catch(() => {
        // Background sync failures must never surface as unhandled rejections.
      })
      .finally(() => {
        activeInFlight = false
      })
  }

  runAll()
  const allTimer = setInterval(runAll, allIntervalMs)
  const activeTimer = setInterval(runActive, activeIntervalMs)

  return {
    setActiveWorkspace: (workspaceId) => {
      activeWorkspaceId = workspaceId
    },
    stop: () => {
      if (stopped) {
        return
      }
      stopped = true
      clearInterval(allTimer)
      clearInterval(activeTimer)
    },
  }
}
