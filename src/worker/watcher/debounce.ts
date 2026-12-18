import { WATCH_EVENT_KINDS, type WatchEventKind } from '@shared-contracts/domain'

export const WATCH_DEBOUNCE_MS = 150

export interface KindDebouncerOptions {
  readonly delayMs?: number | undefined
}

export interface KindDebouncer {
  readonly push: (kinds: WatchEventKind | readonly WatchEventKind[]) => void
  readonly cancel: () => void
}

export function createKindDebouncer(
  onEmit: (kinds: WatchEventKind[]) => void,
  options: KindDebouncerOptions = {},
): KindDebouncer {
  const delayMs = options.delayMs ?? WATCH_DEBOUNCE_MS
  let timer: ReturnType<typeof setTimeout> | null = null
  const pending = new Set<WatchEventKind>()

  const cancel = () => {
    if (timer !== null) {
      clearTimeout(timer)
      timer = null
    }
    pending.clear()
  }

  const push = (kinds: WatchEventKind | readonly WatchEventKind[]) => {
    if (Array.isArray(kinds)) {
      for (const kind of kinds) {
        pending.add(kind)
      }
    } else {
      pending.add(kinds as WatchEventKind)
    }

    if (timer !== null) {
      clearTimeout(timer)
    }
    timer = setTimeout(() => {
      timer = null
      const emitted = WATCH_EVENT_KINDS.filter((kind) => pending.has(kind))
      pending.clear()
      if (emitted.length > 0) {
        onEmit(emitted)
      }
    }, delayMs)
  }

  return { push, cancel }
}
