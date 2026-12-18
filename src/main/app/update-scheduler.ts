import { UPDATE_CHECK_INTERVAL_MS } from './update-check'

export interface UpdateCheckScheduler {
  stop: () => void
}

export interface UpdateCheckSchedulerDependencies {
  check: () => Promise<unknown>
  intervalMs?: number
}

export function startUpdateCheckScheduler(
  dependencies: UpdateCheckSchedulerDependencies,
): UpdateCheckScheduler {
  const intervalMs = dependencies.intervalMs ?? UPDATE_CHECK_INTERVAL_MS
  let stopped = false

  const runCheck = () => {
    if (stopped) {
      return
    }
    void dependencies.check().catch(() => {
      // Background update checks must never surface as unhandled rejections.
    })
  }

  runCheck()
  const timer = setInterval(runCheck, intervalMs)

  return {
    stop: () => {
      if (stopped) {
        return
      }
      stopped = true
      clearInterval(timer)
    },
  }
}
