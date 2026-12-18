import type {
  GithubIssue,
  GithubIssueDetail,
  GithubItemState,
  GithubPullRequest,
} from '@shared-contracts/domain'
import type { RawGithubIssue, RawGithubPullRequest } from '../client/rest-client'

export const RECENT_CLOSED_WINDOW_DAYS = 30
export const RECENT_CLOSED_WINDOW_MS = RECENT_CLOSED_WINDOW_DAYS * 24 * 60 * 60 * 1000

function toItemState(value: string): GithubItemState {
  return value === 'closed' ? 'closed' : 'open'
}

export function isWithinSyncScope(
  state: GithubItemState,
  closedAt: string | null | undefined,
  now: Date,
): boolean {
  if (state === 'open') {
    return true
  }
  if (!closedAt) {
    return false
  }
  const closedAtMs = Date.parse(closedAt)
  if (Number.isNaN(closedAtMs)) {
    return false
  }
  return now.getTime() - closedAtMs <= RECENT_CLOSED_WINDOW_MS
}

export function mapRawIssues(rawIssues: readonly RawGithubIssue[], now: Date): GithubIssue[] {
  const issues: GithubIssue[] = []
  for (const raw of rawIssues) {
    if (raw.pull_request !== undefined && raw.pull_request !== null) {
      continue
    }
    const state = toItemState(raw.state)
    if (!isWithinSyncScope(state, raw.closed_at, now)) {
      continue
    }
    issues.push({
      number: raw.number,
      title: raw.title,
      state,
      body: raw.body ?? '',
      labels: raw.labels.map((label) => label.name),
      authorLogin: raw.user?.login ?? 'unknown',
      htmlUrl: raw.html_url,
      closedAt: raw.closed_at ?? null,
      updatedAt: raw.updated_at ?? null,
    })
  }
  return issues
}

export function mapRawPullRequests(
  rawPullRequests: readonly RawGithubPullRequest[],
  now: Date,
): GithubPullRequest[] {
  const pullRequests: GithubPullRequest[] = []
  for (const raw of rawPullRequests) {
    const state = toItemState(raw.state)
    const closedAt = raw.closed_at ?? null
    const mergedAt = raw.merged_at ?? null
    if (!isWithinSyncScope(state, closedAt ?? mergedAt, now)) {
      continue
    }
    pullRequests.push({
      number: raw.number,
      title: raw.title,
      state,
      body: raw.body ?? '',
      authorLogin: raw.user?.login ?? 'unknown',
      headRef: raw.head?.ref ?? '',
      baseRef: raw.base?.ref ?? '',
      additions: raw.additions,
      deletions: raw.deletions,
      changedFiles: raw.changed_files,
      htmlUrl: raw.html_url,
      closedAt,
      mergedAt,
      updatedAt: raw.updated_at ?? null,
    })
  }
  return pullRequests
}

export function mapRawIssueDetail(raw: RawGithubIssue): GithubIssueDetail {
  const state = toItemState(raw.state)
  return {
    number: raw.number,
    title: raw.title,
    state,
    body: raw.body ?? '',
    labels: raw.labels.map((label) => label.name),
    authorLogin: raw.user?.login ?? 'unknown',
    assignees: (raw.assignees ?? []).map((assignee) => assignee.login),
    htmlUrl: raw.html_url,
    closedAt: raw.closed_at ?? null,
    updatedAt: raw.updated_at ?? null,
  }
}
