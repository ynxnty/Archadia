import type {
  GithubSyncStatus,
  GithubWorkspaceItems,
  GithubWorkspaceOpenPullRequestCount,
  GithubWorkspaceSyncResult,
  Workspace,
} from '@shared-contracts/domain'
import type {
  GithubSyncCacheRepository,
  GithubSyncResource,
} from '../../db/repositories/github-cache'
import type { GithubRestClient } from '../client/rest-client'
import { mapRawIssues, mapRawPullRequests } from './map'

export interface GithubSyncService {
  syncWorkspace: (workspaceId: string) => Promise<GithubWorkspaceSyncResult>
  syncAllWorkspaces: () => Promise<GithubWorkspaceSyncResult[]>
  listWorkspaceItems: (workspaceId: string) => GithubWorkspaceItems
  listOpenPullRequestCounts: () => GithubWorkspaceOpenPullRequestCount[]
}

export interface GithubSyncServiceDependencies {
  cache: GithubSyncCacheRepository
  restClient: GithubRestClient
  findWorkspace: (workspaceId: string) => Workspace | undefined
  listWorkspaces: () => Workspace[]
  now?: (() => Date) | undefined
}

interface WorkspaceTarget {
  id: string
  owner: string
  repo: string
}

function mapClientFailure(kind: 'rate-limited' | 'offline' | 'error'): GithubSyncStatus {
  return kind
}

export function createGithubSyncService(
  dependencies: GithubSyncServiceDependencies,
): GithubSyncService {
  const { cache, restClient } = dependencies
  const now = dependencies.now ?? (() => new Date())
  const inFlight = new Map<string, Promise<GithubWorkspaceSyncResult>>()

  const performSync = async (workspaceId: string): Promise<GithubWorkspaceSyncResult> => {
    const currentTime = now()
    const attemptedAt = currentTime.toISOString()
    const workspace = dependencies.findWorkspace(workspaceId)
    const existingState = cache.getSyncState(workspaceId)
    const previousSyncedAt = existingState?.lastSyncedAt ?? null

    if (!workspace?.issueIntegrationEnabled || !workspace.owner) {
      if (workspace) {
        cache.setSyncState({
          workspaceId,
          lastStatus: 'skipped',
          lastAttemptAt: attemptedAt,
          lastSyncedAt: previousSyncedAt,
        })
      }
      return {
        workspaceId,
        status: 'skipped',
        attemptedAt,
        lastSyncedAt: previousSyncedAt,
      }
    }

    const target: WorkspaceTarget = {
      id: workspace.id,
      owner: workspace.owner,
      repo: workspace.name,
    }

    let fetchedAny = false
    let failureStatus: GithubSyncStatus | null = null
    const resources: GithubSyncResource[] = ['issues', 'pulls']

    for (const resource of resources) {
      const existingResource = cache.getResourceState(target.id, resource)
      const etag = existingResource?.etag ?? null

      if (resource === 'issues') {
        const result = await restClient.fetchIssues({
          owner: target.owner,
          repo: target.repo,
          etag,
        })
        if (result.kind === 'ok') {
          const mapped = mapRawIssues(result.data, currentTime)
          cache.applyIssuesSync(target.id, mapped, result.etag, attemptedAt)
          fetchedAny = true
          continue
        }
        if (result.kind === 'not-modified') {
          cache.markResourceSynced(target.id, 'issues', result.etag ?? etag, attemptedAt)
          continue
        }
        failureStatus = mapClientFailure(result.kind)
        break
      }

      const result = await restClient.fetchPullRequests({
        owner: target.owner,
        repo: target.repo,
        etag,
      })
      if (result.kind === 'ok') {
        const mapped = mapRawPullRequests(result.data, currentTime)
        cache.applyPullRequestsSync(target.id, mapped, result.etag, attemptedAt)
        fetchedAny = true
        continue
      }
      if (result.kind === 'not-modified') {
        cache.markResourceSynced(target.id, 'pulls', result.etag ?? etag, attemptedAt)
        continue
      }
      failureStatus = mapClientFailure(result.kind)
      break
    }

    const status: GithubSyncStatus = failureStatus ?? (fetchedAny ? 'synced' : 'not-modified')
    const succeeded = status === 'synced' || status === 'not-modified'
    const lastSyncedAt = succeeded ? attemptedAt : previousSyncedAt

    cache.setSyncState({
      workspaceId,
      lastStatus: status,
      lastAttemptAt: attemptedAt,
      lastSyncedAt,
    })

    return {
      workspaceId,
      status,
      attemptedAt,
      lastSyncedAt,
    }
  }

  const syncWorkspace = (workspaceId: string): Promise<GithubWorkspaceSyncResult> => {
    const existing = inFlight.get(workspaceId)
    if (existing) {
      return existing
    }
    const promise = performSync(workspaceId).finally(() => {
      inFlight.delete(workspaceId)
    })
    inFlight.set(workspaceId, promise)
    return promise
  }

  return {
    syncWorkspace,
    syncAllWorkspaces: async () => {
      const results: GithubWorkspaceSyncResult[] = []
      for (const workspace of dependencies.listWorkspaces()) {
        results.push(await syncWorkspace(workspace.id))
      }
      return results
    },
    listWorkspaceItems: (workspaceId) => {
      const state = cache.getSyncState(workspaceId)
      return {
        workspaceId,
        issues: cache.listIssues(workspaceId),
        pullRequests: cache.listPullRequests(workspaceId),
        lastSyncedAt: state?.lastSyncedAt ?? null,
        lastSyncStatus: state?.lastStatus ?? null,
        offline: state?.lastStatus === 'offline',
        rateLimited: state?.lastStatus === 'rate-limited',
      }
    },
    listOpenPullRequestCounts: () => {
      const cachedCounts = new Map(
        cache
          .listOpenPullRequestCounts()
          .map((entry) => [entry.workspaceId, entry.openPullRequestCount]),
      )
      return dependencies.listWorkspaces().map((workspace) => ({
        workspaceId: workspace.id,
        openPullRequestCount: cachedCounts.get(workspace.id) ?? 0,
      }))
    },
  }
}
