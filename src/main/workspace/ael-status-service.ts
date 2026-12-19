import {
  type AelStatusCheckResult,
  type AelStatusView,
  SUPPORTED_AEL_VERSION,
  type WatchEventKind,
  type Workspace,
} from '@shared-contracts/domain'
import type { AelStatusRepository } from '../db/repositories/ael-status'
import { WorkspaceNotFoundError } from './errors'

export interface AelStatusService {
  get: (workspaceId: string) => Promise<AelStatusView>
  refresh: (workspaceId: string) => Promise<AelStatusView>
  handleWatchEvent: (
    workspaceId: string,
    kind: WatchEventKind,
  ) => Promise<AelStatusView | undefined>
}

export interface AelStatusServiceDependencies {
  repository: AelStatusRepository
  findWorkspace: (workspaceId: string) => Workspace | undefined
  checkStatus: (input: { readonly rootPath: string }) => Promise<AelStatusCheckResult>
  now?: () => Date
}

function workerFailureResult(): AelStatusCheckResult {
  return {
    status: 'cli-error',
    violationCount: 0,
    aelVersion: null,
    supportedVersion: SUPPORTED_AEL_VERSION,
    errorCode: 'WORKER_UNAVAILABLE',
    errorMessage: 'The background worker is unavailable',
  }
}

export function createAelStatusService(
  dependencies: AelStatusServiceDependencies,
): AelStatusService {
  const now = dependencies.now ?? (() => new Date())

  async function refresh(workspaceId: string): Promise<AelStatusView> {
    const workspace = dependencies.findWorkspace(workspaceId)
    if (!workspace) {
      throw new WorkspaceNotFoundError(workspaceId)
    }

    let result: AelStatusCheckResult
    try {
      result = await dependencies.checkStatus({ rootPath: workspace.localPath })
    } catch {
      result = workerFailureResult()
    }

    return dependencies.repository.save(workspaceId, result, now().toISOString())
  }

  return {
    get: async (workspaceId) => {
      const existing = dependencies.repository.get(workspaceId)
      if (existing) {
        return existing
      }
      return refresh(workspaceId)
    },
    refresh,
    handleWatchEvent: async (workspaceId, kind) => {
      if (kind !== 'ael') {
        return undefined
      }
      return refresh(workspaceId)
    },
  }
}
