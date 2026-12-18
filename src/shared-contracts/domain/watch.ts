export const WATCH_EVENT_KINDS = ['ael', 'adr', 'branch'] as const

export type WatchEventKind = (typeof WATCH_EVENT_KINDS)[number]

export interface WorkspaceWatchEvent {
  workspaceId: string
  kind: WatchEventKind
}

export interface WatcherEvent {
  kind: WatchEventKind
}
