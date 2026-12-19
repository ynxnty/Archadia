import {
  GITHUB_PULL_REQUEST_FILE_LIMIT,
  type GithubIssueDetail,
  type GithubPullRequestFiles,
  type GithubSyncStatus,
  type GithubWorkspaceItems,
  type GithubWorkspaceOpenPullRequestCount,
  type GithubWorkspaceSyncResult,
  type Workspace,
} from '@shared-contracts/domain'
import type {
  GithubSyncCacheRepository,
  GithubSyncResource,
} from '../../db/repositories/github-cache'
import type { SearchRepository } from '../../db/repositories/search'
import type { GithubClientResult, GithubRestClient } from '../client/rest-client'
import { GithubRequestError, GithubWorkspaceNotFoundError } from '../errors'
import { mapRawIssueDetail, mapRawIssues, mapRawPullRequests } from './map'

export interface GithubSyncService {
  syncWorkspace: (workspaceId: string) => Promise<GithubWorkspaceSyncResult>
  syncAllWorkspaces: () => Promise<GithubWorkspaceSyncResult[]>
  listWorkspaceItems: (workspaceId: string) => GithubWorkspaceItems
  listOpenPullRequestCounts: () => GithubWorkspaceOpenPullRequestCount[]
  getPullRequestFiles: (workspaceId: string, pullNumber: number) => Promise<GithubPullRequestFiles>
  getIssueDetail: (workspaceId: string, issueNumber: number) => Promise<GithubIssueDetail>
  getClosingIssues: (workspaceId: string, pullNumber: number) => Promise<number[]>
}

export interface GithubSyncServiceDependencies {
  cache: GithubSyncCacheRepository
  restClient: GithubRestClient
  findWorkspace: (workspaceId: string) => Workspace | undefined
  listWorkspaces: () => Workspace[]
  searchIndex?: Pick<SearchRepository, 'indexIssues' | 'indexPullRequests'>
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

function toFailure<T>(result: Exclude<GithubClientResult<T>, { kind: 'ok' }>): GithubRequestError {
  switch (result.kind) {
    case 'rate-limited':
      return new GithubRequestError('rate-limited', 'GitHub API rate limit exceeded', {
        retryAt: result.retryAt,
      })
    case 'offline':
      return new GithubRequestError('offline', 'GitHub API is unreachable')
    case 'error':
      return new GithubRequestError('error', result.message, { status: result.status })
    case 'not-modified':
      return new GithubRequestError('error', 'GitHub API returned not modified', { status: 304 })
  }
}

export function createGithubSyncService(
  dependencies: GithubSyncServiceDependencies,
): GithubSyncService {
  const { cache, restClient } = dependencies
  const now = dependencies.now ?? (() => new Date())
  const inFlight = new Map<string, Promise<GithubWorkspaceSyncResult>>()

  const requireGithubTarget = (workspaceId: string): WorkspaceTarget => {
    const workspace = dependencies.findWorkspace(workspaceId)
    if (!workspace) {
      throw new GithubWorkspaceNotFoundError(workspaceId)
    }
    if (!workspace.issueIntegrationEnabled || !workspace.owner) {
      throw new GithubRequestError(
        'unavailable',
        'GitHub integration is disabled for this workspace',
      )
    }
    return { id: workspace.id, owner: workspace.owner, repo: workspace.name }
  }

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
          dependencies.searchIndex?.indexIssues(target.id, mapped)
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
        dependencies.searchIndex?.indexPullRequests(target.id, mapped)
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
    getPullRequestFiles: async (workspaceId, pullNumber) => {
      const target = requireGithubTarget(workspaceId)
      const result = await restClient.fetchPullRequestFiles({
        owner: target.owner,
        repo: target.repo,
        pullNumber,
      })
      if (result.kind !== 'ok') {
        throw toFailure(result)
      }
      const cachedPull = cache
        .listPullRequests(workspaceId)
        .find((pullRequest) => pullRequest.number === pullNumber)
      return {
        workspaceId,
        pullNumber,
        files: result.data.files.map((file) => ({
          filename: file.filename,
          previousFilename: file.previous_filename ?? null,
          status: file.status,
          additions: file.additions,
          deletions: file.deletions,
          changes: file.changes,
        })),
        exceedsFileLimit:
          result.data.exceedsFileLimit ||
          (cachedPull?.changedFiles ?? 0) > GITHUB_PULL_REQUEST_FILE_LIMIT,
      }
    },
    getIssueDetail: async (workspaceId, issueNumber) => {
      const target = requireGithubTarget(workspaceId)
      const result = await restClient.fetchIssueDetail({
        owner: target.owner,
        repo: target.repo,
        issueNumber,
      })
      if (result.kind !== 'ok') {
        throw toFailure(result)
      }
      return mapRawIssueDetail(result.data)
    },
    getClosingIssues: async (workspaceId, pullNumber) => {
      const target = requireGithubTarget(workspaceId)
      const result = await restClient.fetchClosingIssuesReferences({
        owner: target.owner,
        repo: target.repo,
        pullNumber,
      })
      if (result.kind !== 'ok') {
        throw toFailure(result)
      }
      return result.data
    },
  }
}
