import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  classifyWatchEvent,
  createKindDebouncer,
  resolveAdrDirectory,
  type WatcherFileEvent,
  type WatcherSubscribe,
  watchWorkspace,
} from './index'

const tempDirectories: string[] = []

afterEach(() => {
  vi.useRealTimers()
  for (const directory of tempDirectories.splice(0)) {
    rmSync(directory, { recursive: true, force: true })
  }
})

function createTempRepository(): string {
  const root = mkdtempSync(join(tmpdir(), 'archadia-watcher-'))
  tempDirectories.push(root)
  mkdirSync(join(root, '.ael', '.gen'), { recursive: true })
  mkdirSync(join(root, 'docs', 'adr'), { recursive: true })
  mkdirSync(join(root, '.git', 'objects'), { recursive: true })
  mkdirSync(join(root, 'src'), { recursive: true })
  writeFileSync(join(root, '.git', 'HEAD'), 'ref: refs/heads/main\n')
  return realpathSync(root)
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function createFakeSubscribe() {
  let callback: ((error: Error | null, events: WatcherFileEvent[]) => unknown) | null = null
  let subscribeOptions: { ignore: string[] } | undefined
  let resolveSubscribed: () => void = () => {}
  const subscribed = new Promise<void>((resolve) => {
    resolveSubscribed = resolve
  })
  const unsubscribe = vi.fn(async () => {})
  const subscribe: WatcherSubscribe = vi.fn(async (_directory, nextCallback, options) => {
    callback = nextCallback
    subscribeOptions = options
    resolveSubscribed()
    return { unsubscribe }
  })

  return {
    subscribe,
    unsubscribe,
    subscribed,
    get options() {
      return subscribeOptions
    },
    emit(events: WatcherFileEvent[]) {
      callback?.(null, events)
    },
    fail(error: Error) {
      callback?.(error, [])
    },
  }
}

describe('createKindDebouncer', () => {
  it('coalesces bursts and emits each changed kind once after the 150ms window', () => {
    vi.useFakeTimers()
    const onEmit = vi.fn()
    const debouncer = createKindDebouncer(onEmit, { delayMs: 150 })

    debouncer.push('ael')
    debouncer.push(['ael', 'branch'])
    vi.advanceTimersByTime(149)
    expect(onEmit).not.toHaveBeenCalled()

    debouncer.push('adr')
    vi.advanceTimersByTime(149)
    expect(onEmit).not.toHaveBeenCalled()

    vi.advanceTimersByTime(1)
    expect(onEmit).toHaveBeenCalledTimes(1)
    expect(onEmit).toHaveBeenCalledWith(['ael', 'adr', 'branch'])

    vi.advanceTimersByTime(1000)
    expect(onEmit).toHaveBeenCalledTimes(1)
  })

  it('drops pending kinds when canceled', () => {
    vi.useFakeTimers()
    const onEmit = vi.fn()
    const debouncer = createKindDebouncer(onEmit, { delayMs: 150 })

    debouncer.push('ael')
    debouncer.cancel()
    vi.advanceTimersByTime(500)

    expect(onEmit).not.toHaveBeenCalled()
  })
})

describe('classifyWatchEvent', () => {
  const root = join(process.cwd(), 'repo')

  it('classifies .ael changes as ael and excludes .ael/.gen', () => {
    expect(classifyWatchEvent(root, join(root, '.ael', 'system.k'), null)).toBe('ael')
    expect(classifyWatchEvent(root, join(root, '.ael'), null)).toBe('ael')
    expect(classifyWatchEvent(root, join(root, '.ael', '.gen', 'report.json'), null)).toBeNull()
    expect(classifyWatchEvent(root, join(root, '.ael', '.gen'), null)).toBeNull()
    expect(classifyWatchEvent(root, join(root, '.ael', '.generated', 'x.k'), null)).toBe('ael')
  })

  it('classifies .git/HEAD as branch and ignores other git paths', () => {
    expect(classifyWatchEvent(root, join(root, '.git', 'HEAD'), null)).toBe('branch')
    expect(classifyWatchEvent(root, join(root, '.git', 'refs', 'heads', 'main'), null)).toBeNull()
    expect(classifyWatchEvent(root, join(root, '.git', 'index'), null)).toBeNull()
  })

  it('classifies the ADR directory as adr', () => {
    expect(classifyWatchEvent(root, join(root, 'docs', 'adr', '0001-record.md'), 'docs/adr')).toBe(
      'adr',
    )
    expect(classifyWatchEvent(root, join(root, 'docs', 'adr'), 'docs/adr')).toBe('adr')
    expect(classifyWatchEvent(root, join(root, 'docs', 'other', '0001.md'), 'docs/adr')).toBeNull()
  })

  it('ignores paths outside the workspace root', () => {
    expect(classifyWatchEvent(root, join(root, '..', 'other', '.ael', 'x.k'), 'adr')).toBeNull()
    expect(classifyWatchEvent(root, join(root, 'src', 'index.ts'), null)).toBeNull()
  })
})

describe('resolveAdrDirectory', () => {
  it('detects the first existing ADR directory in spec order', async () => {
    const root = mkdtempSync(join(tmpdir(), 'archadia-adr-dir-'))
    tempDirectories.push(root)
    mkdirSync(join(root, 'docs', 'decisions'), { recursive: true })
    mkdirSync(join(root, 'docs', 'adr'), { recursive: true })

    await expect(resolveAdrDirectory(root, null)).resolves.toBe('docs/adr')
  })

  it('uses an overridden directory and rejects paths escaping the root', async () => {
    const root = mkdtempSync(join(tmpdir(), 'archadia-adr-override-'))
    tempDirectories.push(root)

    await expect(resolveAdrDirectory(root, 'architecture/decisions')).resolves.toBe(
      'architecture/decisions',
    )
    await expect(resolveAdrDirectory(root, join(root, 'custom', 'adr'))).resolves.toBe('custom/adr')
    await expect(resolveAdrDirectory(root, '../outside')).resolves.toBeNull()
    await expect(resolveAdrDirectory(root, null)).resolves.toBeNull()
  })
})

describe('watchWorkspace', () => {
  it('debounces bursts and routes ael, adr, and branch events', async () => {
    const root = createTempRepository()
    const fake = createFakeSubscribe()
    const stream = watchWorkspace(
      { rootPath: root, adrDirectory: null },
      { subscribe: fake.subscribe, debounceMs: 60 },
    )

    await fake.subscribed

    const ignore = fake.options?.ignore ?? []
    expect(ignore).toContain(join(root, '.ael', '.gen'))
    expect(ignore).toContain(join(root, '.git', 'objects'))
    expect(ignore).toContain(join(root, 'src'))
    expect(ignore).not.toContain(join(root, '.git', 'HEAD'))

    fake.emit([
      { path: join(root, '.ael', 'system.k'), type: 'update' },
      { path: join(root, '.ael', 'system.k'), type: 'update' },
      { path: join(root, '.ael', '.gen', 'snapshot.json'), type: 'create' },
      { path: join(root, 'docs', 'adr', '0001-record.md'), type: 'create' },
      { path: join(root, '.git', 'HEAD'), type: 'update' },
      { path: join(root, 'src', 'index.ts'), type: 'update' },
    ])

    let settled = false
    const first = stream.next()
    void first.then(() => {
      settled = true
    })
    await sleep(20)
    expect(settled).toBe(false)

    await expect(first).resolves.toEqual({ value: { kind: 'ael' }, done: false })
    await expect(stream.next()).resolves.toEqual({ value: { kind: 'adr' }, done: false })
    await expect(stream.next()).resolves.toEqual({ value: { kind: 'branch' }, done: false })

    const nextAfterIgnored = stream.next()
    fake.emit([{ path: join(root, '.ael', '.gen', 'snapshot.json'), type: 'update' }])
    await sleep(90)
    let ignoredSettled = false
    void nextAfterIgnored.then(() => {
      ignoredSettled = true
    })
    await sleep(0)
    expect(ignoredSettled).toBe(false)

    fake.emit([{ path: join(root, '.git', 'HEAD'), type: 'update' }])
    await expect(nextAfterIgnored).resolves.toEqual({
      value: { kind: 'branch' },
      done: false,
    })

    await stream.return?.()
    expect(fake.unsubscribe).toHaveBeenCalledTimes(1)
  })

  it('unsubscribes when the consumer stops while waiting for an event', async () => {
    const root = createTempRepository()
    const fake = createFakeSubscribe()
    const stream = watchWorkspace(
      { rootPath: root, adrDirectory: null },
      { subscribe: fake.subscribe, debounceMs: 60 },
    )
    await fake.subscribed

    const pending = stream.next()
    await stream.return?.()

    await expect(pending).resolves.toMatchObject({ done: true })
    expect(fake.unsubscribe).toHaveBeenCalledTimes(1)
  })

  it('unsubscribes when the abort signal fires', async () => {
    const root = createTempRepository()
    const fake = createFakeSubscribe()
    const controller = new AbortController()
    const stream = watchWorkspace(
      { rootPath: root, adrDirectory: null },
      { subscribe: fake.subscribe, debounceMs: 60, signal: controller.signal },
    )
    await fake.subscribed

    const pending = stream.next()
    controller.abort()

    await expect(pending).resolves.toMatchObject({ done: true })
    await vi.waitFor(() => {
      expect(fake.unsubscribe).toHaveBeenCalledTimes(1)
    })
  })

  it('surfaces subscription errors to the consumer', async () => {
    const root = createTempRepository()
    const subscribe: WatcherSubscribe = vi.fn(async () => {
      throw new Error('watch failed')
    })
    const stream = watchWorkspace(
      { rootPath: root, adrDirectory: null },
      { subscribe, debounceMs: 20 },
    )

    await expect(stream.next()).rejects.toThrow('watch failed')
  })

  it('observes real filesystem changes through @parcel/watcher', async () => {
    const root = createTempRepository()
    await sleep(300)
    const stream = watchWorkspace({ rootPath: root, adrDirectory: null }, { debounceMs: 40 })

    try {
      await sleep(150)
      writeFileSync(join(root, '.ael', 'system.k'), 'component x {}\n')

      const result = await Promise.race([
        stream.next(),
        sleep(5000).then(() => {
          throw new Error('Timed out waiting for a watch event')
        }),
      ])

      expect(result).toEqual({ value: { kind: 'ael' }, done: false })
    } finally {
      await stream.return?.()
    }
  }, 10_000)
})
