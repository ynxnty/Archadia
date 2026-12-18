export const GITHUB_ITEM_STATES = ['open', 'closed'] as const

export type GithubItemState = (typeof GITHUB_ITEM_STATES)[number]

export const GITHUB_SYNC_STATUSES = [
  'synced',
  'not-modified',
  'rate-limited',
  'offline',
  'error',
  'skipped',
] as const

export type GithubSyncStatus = (typeof GITHUB_SYNC_STATUSES)[number]

export interface GithubIssue {
  number: number
  title: string
  state: GithubItemState
  body: string
  labels: string[]
  authorLogin: string
  htmlUrl: string
  closedAt: string | null
  updatedAt: string | null
}

export interface GithubPullRequest {
  number: number
  title: string
  state: GithubItemState
  body: string
  authorLogin: string
  headRef: string
  baseRef: string
  additions: number
  deletions: number
  changedFiles: number
  htmlUrl: string
  closedAt: string | null
  mergedAt: string | null
  updatedAt: string | null
}

export interface GithubWorkspaceSyncResult {
  workspaceId: string
  status: GithubSyncStatus
  attemptedAt: string
  lastSyncedAt: string | null
}

export interface GithubWorkspaceItems {
  workspaceId: string
  issues: GithubIssue[]
  pullRequests: GithubPullRequest[]
  lastSyncedAt: string | null
  lastSyncStatus: GithubSyncStatus | null
  offline: boolean
  rateLimited: boolean
}

export interface GithubWorkspaceOpenPullRequestCount {
  workspaceId: string
  openPullRequestCount: number
}

export interface GithubPullFile {
  filename: string
  previousFilename: string | null
  status: string
  additions: number
  deletions: number
  changes: number
}

export interface GithubPullRequestFiles {
  workspaceId: string
  pullNumber: number
  files: GithubPullFile[]
  exceedsFileLimit: boolean
}

export interface GithubIssueDetail extends GithubIssue {
  assignees: string[]
}

export const GITHUB_PULL_REQUEST_FILE_LIMIT = 3000
