import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  GITHUB_SYNC_ACTIVE_INTERVAL_MS,
  GITHUB_SYNC_ALL_INTERVAL_MS,
  startGithubSyncScheduler,
} from './scheduler'

afterEach(() => {
  vi.useRealTimers()
})

describe('GitHub sync scheduler', () => {
  it('syncs all workspaces immediately and then every 10 minutes', async () => {
    vi.useFakeTimers()
    const syncAll = vi.fn(async () => undefined)
    const syncWorkspace = vi.fn(async () => undefined)

    const scheduler = startGithubSyncScheduler({ syncAll, syncWorkspace })
    expect(GITHUB_SYNC_ALL_INTERVAL_MS).toBe(10 * 60 * 1000)
    expect(syncAll).toHaveBeenCalledTimes(1)

    await vi.advanceTimersByTimeAsync(GITHUB_SYNC_ALL_INTERVAL_MS - 1)
    expect(syncAll).toHaveBeenCalledTimes(1)

    await vi.advanceTimersByTimeAsync(1)
    expect(syncAll).toHaveBeenCalledTimes(2)

    scheduler.stop()
    await vi.advanceTimersByTimeAsync(GITHUB_SYNC_ALL_INTERVAL_MS * 2)
    expect(syncAll).toHaveBeenCalledTimes(2)
  })

  it('syncs the active workspace every minute and stops when it is cleared', async () => {
    vi.useFakeTimers()
    const syncAll = vi.fn(async () => undefined)
    const syncWorkspace = vi.fn(async () => undefined)

    const scheduler = startGithubSyncScheduler({ syncAll, syncWorkspace })
    expect(GITHUB_SYNC_ACTIVE_INTERVAL_MS).toBe(60 * 1000)

    await vi.advanceTimersByTimeAsync(GITHUB_SYNC_ACTIVE_INTERVAL_MS)
    expect(syncWorkspace).not.toHaveBeenCalled()

    scheduler.setActiveWorkspace('ws-1')
    await vi.advanceTimersByTimeAsync(GITHUB_SYNC_ACTIVE_INTERVAL_MS - 1)
    expect(syncWorkspace).not.toHaveBeenCalled()

    await vi.advanceTimersByTimeAsync(1)
    expect(syncWorkspace).toHaveBeenCalledTimes(1)
    expect(syncWorkspace).toHaveBeenCalledWith('ws-1')

    await vi.advanceTimersByTimeAsync(GITHUB_SYNC_ACTIVE_INTERVAL_MS)
    expect(syncWorkspace).toHaveBeenCalledTimes(2)

    scheduler.setActiveWorkspace(null)
    await vi.advanceTimersByTimeAsync(GITHUB_SYNC_ACTIVE_INTERVAL_MS * 2)
    expect(syncWorkspace).toHaveBeenCalledTimes(2)

    scheduler.stop()
  })

  it('does not surface background sync failures and stops cleanly', async () => {
    vi.useFakeTimers()
    const syncAll = vi.fn(async () => {
      throw new Error('offline')
    })
    const syncWorkspace = vi.fn(async () => {
      throw new Error('offline')
    })

    const scheduler = startGithubSyncScheduler({ syncAll, syncWorkspace })
    scheduler.setActiveWorkspace('ws-1')
    await vi.advanceTimersByTimeAsync(GITHUB_SYNC_ALL_INTERVAL_MS)
    expect(syncAll).toHaveBeenCalledTimes(2)
    expect(syncWorkspace).toHaveBeenCalledTimes(10)

    scheduler.stop()
    await vi.advanceTimersByTimeAsync(GITHUB_SYNC_ALL_INTERVAL_MS * 2)
    expect(syncAll).toHaveBeenCalledTimes(2)
    expect(syncWorkspace).toHaveBeenCalledTimes(10)
  })
})
