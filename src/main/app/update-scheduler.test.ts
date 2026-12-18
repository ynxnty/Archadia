import { afterEach, describe, expect, it, vi } from 'vitest'
import { startUpdateCheckScheduler } from './update-scheduler'

afterEach(() => {
  vi.useRealTimers()
})

describe('update check scheduler', () => {
  it('checks immediately on startup and then every 24 hours', async () => {
    vi.useFakeTimers()
    const check = vi.fn(async () => undefined)

    const scheduler = startUpdateCheckScheduler({ check })
    expect(check).toHaveBeenCalledTimes(1)

    await vi.advanceTimersByTimeAsync(24 * 60 * 60 * 1000 - 1)
    expect(check).toHaveBeenCalledTimes(1)

    await vi.advanceTimersByTimeAsync(1)
    expect(check).toHaveBeenCalledTimes(2)

    await vi.advanceTimersByTimeAsync(24 * 60 * 60 * 1000)
    expect(check).toHaveBeenCalledTimes(3)

    scheduler.stop()
  })

  it('stops scheduled checks without throwing when a check rejects', async () => {
    vi.useFakeTimers()
    const check = vi.fn(async () => {
      throw new Error('offline')
    })

    const scheduler = startUpdateCheckScheduler({ check })
    expect(check).toHaveBeenCalledTimes(1)

    await vi.advanceTimersByTimeAsync(24 * 60 * 60 * 1000)
    expect(check).toHaveBeenCalledTimes(2)

    scheduler.stop()
    await vi.advanceTimersByTimeAsync(48 * 60 * 60 * 1000)
    expect(check).toHaveBeenCalledTimes(2)
  })
})
