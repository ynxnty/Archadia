import {
  type AelSpecLoadResult,
  type AelSpecView,
  SUPPORTED_AEL_VERSION,
  type WatchEventKind,
  type Workspace,
} from '@shared-contracts/domain'
import type { AelSpecRepository } from '../db/repositories/ael-spec'
import { WorkspaceNotFoundError } from './errors'

export interface AelSpecService {
  get: (workspaceId: string) => Promise<AelSpecView>
  refresh: (workspaceId: string) => Promise<AelSpecView>
  handleWatchEvent: (workspaceId: string, kind: WatchEventKind) => Promise<AelSpecView | undefined>
}

export interface AelSpecServiceDependencies {
  repository: AelSpecRepository
  findWorkspace: (workspaceId: string) => Workspace | undefined
  loadSpec: (input: { readonly rootPath: string }) => Promise<AelSpecLoadResult>
  now?: () => Date
}

function workerFailureResult(): AelSpecLoadResult {
  return {
    status: 'cli-error',
    aelVersion: null,
    supportedVersion: SUPPORTED_AEL_VERSION,
    errorCode: 'WORKER_UNAVAILABLE',
    errorMessage: 'The background worker is unavailable',
    snapshot: null,
  }
}

export function createAelSpecService(dependencies: AelSpecServiceDependencies): AelSpecService {
  const now = dependencies.now ?? (() => new Date())

  async function refresh(workspaceId: string): Promise<AelSpecView> {
    const workspace = dependencies.findWorkspace(workspaceId)
    if (!workspace) {
      throw new WorkspaceNotFoundError(workspaceId)
    }

    let result: AelSpecLoadResult
    try {
      result = await dependencies.loadSpec({ rootPath: workspace.localPath })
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
