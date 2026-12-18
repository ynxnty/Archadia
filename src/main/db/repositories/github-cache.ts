import type {
  GithubIssue,
  GithubItemState,
  GithubPullRequest,
  GithubSyncStatus,
  GithubWorkspaceOpenPullRequestCount,
} from '@shared-contracts/domain'
import { and, eq } from 'drizzle-orm'
import type { ArchadiaDatabase } from '../database'
import { githubIssues, githubPullRequests, githubSyncResources, githubSyncStates } from '../schema'

export type GithubSyncResource = 'issues' | 'pulls'

export interface GithubSyncResourceState {
  etag: string | null
  syncedAt: string | null
}

export interface GithubSyncState {
  workspaceId: string
  lastStatus: GithubSyncStatus
  lastAttemptAt: string
  lastSyncedAt: string | null
}

export interface GithubSyncCacheRepository {
  getResourceState: (
    workspaceId: string,
    resource: GithubSyncResource,
  ) => GithubSyncResourceState | undefined
  applyIssuesSync: (
    workspaceId: string,
    issues: readonly GithubIssue[],
    etag: string | null,
    syncedAt: string,
  ) => void
  applyPullRequestsSync: (
    workspaceId: string,
    pullRequests: readonly GithubPullRequest[],
    etag: string | null,
    syncedAt: string,
  ) => void
  markResourceSynced: (
    workspaceId: string,
    resource: GithubSyncResource,
    etag: string | null,
    syncedAt: string,
  ) => void
  listIssues: (workspaceId: string) => GithubIssue[]
  listPullRequests: (workspaceId: string) => GithubPullRequest[]
  getSyncState: (workspaceId: string) => GithubSyncState | undefined
  setSyncState: (state: GithubSyncState) => void
  listOpenPullRequestCounts: () => GithubWorkspaceOpenPullRequestCount[]
}

function parseItemState(value: string): GithubItemState {
  return value === 'closed' ? 'closed' : 'open'
}

function parseSyncStatus(value: string): GithubSyncStatus {
  switch (value) {
    case 'synced':
    case 'not-modified':
    case 'rate-limited':
    case 'offline':
    case 'error':
    case 'skipped':
      return value
    default:
      return 'error'
  }
}

export function createGithubSyncCacheRepository(db: ArchadiaDatabase): GithubSyncCacheRepository {
  const upsertResource = (
    target: Pick<ArchadiaDatabase, 'insert'>,
    workspaceId: string,
    resource: GithubSyncResource,
    etag: string | null,
    syncedAt: string,
  ) => {
    target
      .insert(githubSyncResources)
      .values({ workspaceId, resource, etag, syncedAt })
      .onConflictDoUpdate({
        target: [githubSyncResources.workspaceId, githubSyncResources.resource],
        set: { etag, syncedAt },
      })
      .run()
  }

  return {
    getResourceState: (workspaceId, resource) => {
      const row = db
        .select({
          etag: githubSyncResources.etag,
          syncedAt: githubSyncResources.syncedAt,
        })
        .from(githubSyncResources)
        .where(
          and(
            eq(githubSyncResources.workspaceId, workspaceId),
            eq(githubSyncResources.resource, resource),
          ),
        )
        .get()
      return row ? { etag: row.etag, syncedAt: row.syncedAt } : undefined
    },
    applyIssuesSync: (workspaceId, issues, etag, syncedAt) => {
      db.transaction((tx) => {
        tx.delete(githubIssues).where(eq(githubIssues.workspaceId, workspaceId)).run()
        if (issues.length > 0) {
          tx.insert(githubIssues)
            .values(
              issues.map((issue) => ({
                workspaceId,
                number: issue.number,
                title: issue.title,
                state: issue.state,
                body: issue.body,
                labels: issue.labels,
                authorLogin: issue.authorLogin,
                htmlUrl: issue.htmlUrl,
                closedAt: issue.closedAt,
                updatedAt: issue.updatedAt,
              })),
            )
            .run()
        }
        upsertResource(tx, workspaceId, 'issues', etag, syncedAt)
      })
    },
    applyPullRequestsSync: (workspaceId, pullRequests, etag, syncedAt) => {
      db.transaction((tx) => {
        tx.delete(githubPullRequests).where(eq(githubPullRequests.workspaceId, workspaceId)).run()
        if (pullRequests.length > 0) {
          tx.insert(githubPullRequests)
            .values(
              pullRequests.map((pullRequest) => ({
                workspaceId,
                number: pullRequest.number,
                title: pullRequest.title,
                state: pullRequest.state,
                body: pullRequest.body,
                authorLogin: pullRequest.authorLogin,
                headRef: pullRequest.headRef,
                baseRef: pullRequest.baseRef,
                additions: pullRequest.additions,
                deletions: pullRequest.deletions,
                changedFiles: pullRequest.changedFiles,
                htmlUrl: pullRequest.htmlUrl,
                closedAt: pullRequest.closedAt,
                mergedAt: pullRequest.mergedAt,
                updatedAt: pullRequest.updatedAt,
              })),
            )
            .run()
        }
        upsertResource(tx, workspaceId, 'pulls', etag, syncedAt)
      })
    },
    markResourceSynced: (workspaceId, resource, etag, syncedAt) => {
      upsertResource(db, workspaceId, resource, etag, syncedAt)
    },
    listIssues: (workspaceId) =>
      db
        .select()
        .from(githubIssues)
        .where(eq(githubIssues.workspaceId, workspaceId))
        .all()
        .map((row) => ({
          number: row.number,
          title: row.title,
          state: parseItemState(row.state),
          body: row.body,
          labels: row.labels,
          authorLogin: row.authorLogin,
          htmlUrl: row.htmlUrl,
          closedAt: row.closedAt,
          updatedAt: row.updatedAt,
        })),
    listPullRequests: (workspaceId) =>
      db
        .select()
        .from(githubPullRequests)
        .where(eq(githubPullRequests.workspaceId, workspaceId))
        .all()
        .map((row) => ({
          number: row.number,
          title: row.title,
          state: parseItemState(row.state),
          body: row.body,
          authorLogin: row.authorLogin,
          headRef: row.headRef,
          baseRef: row.baseRef,
          additions: row.additions,
          deletions: row.deletions,
          changedFiles: row.changedFiles,
          htmlUrl: row.htmlUrl,
          closedAt: row.closedAt,
          mergedAt: row.mergedAt,
          updatedAt: row.updatedAt,
        })),
    getSyncState: (workspaceId) => {
      const row = db
        .select()
        .from(githubSyncStates)
        .where(eq(githubSyncStates.workspaceId, workspaceId))
        .get()
      if (!row) {
        return undefined
      }
      return {
        workspaceId: row.workspaceId,
        lastStatus: parseSyncStatus(row.lastStatus),
        lastAttemptAt: row.lastAttemptAt,
        lastSyncedAt: row.lastSyncedAt,
      }
    },
    setSyncState: (state) => {
      db.insert(githubSyncStates)
        .values({
          workspaceId: state.workspaceId,
          lastStatus: state.lastStatus,
          lastAttemptAt: state.lastAttemptAt,
          lastSyncedAt: state.lastSyncedAt,
        })
        .onConflictDoUpdate({
          target: githubSyncStates.workspaceId,
          set: {
            lastStatus: state.lastStatus,
            lastAttemptAt: state.lastAttemptAt,
            lastSyncedAt: state.lastSyncedAt,
          },
        })
        .run()
    },
    listOpenPullRequestCounts: () => {
      const rows = db
        .select({ workspaceId: githubPullRequests.workspaceId })
        .from(githubPullRequests)
        .where(eq(githubPullRequests.state, 'open'))
        .all()
      const counts = new Map<string, number>()
      for (const row of rows) {
        counts.set(row.workspaceId, (counts.get(row.workspaceId) ?? 0) + 1)
      }
      return Array.from(counts, ([workspaceId, openPullRequestCount]) => ({
        workspaceId,
        openPullRequestCount,
      }))
    },
  }
}
