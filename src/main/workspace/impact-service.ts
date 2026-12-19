import type {
  AelSpecSnapshot,
  AelSpecView,
  GithubPullRequestFiles,
  PullRequestImpactEvaluation,
  PullRequestImpactFile,
  PullRequestImpactResult,
  Workspace,
} from '@shared-contracts/domain'
import { WorkspaceNotFoundError } from './errors'

export interface ImpactService {
  evaluatePullRequest: (workspaceId: string, pullNumber: number) => Promise<PullRequestImpactResult>
}

export interface ImpactEvaluationWorkerInput {
  rootPath: string
  snapshot: AelSpecSnapshot
  files: PullRequestImpactFile[]
}

export interface ImpactServiceDependencies {
  findWorkspace: (workspaceId: string) => Workspace | undefined
  getSpec: (workspaceId: string) => Promise<AelSpecView>
  getPullRequestFiles: (workspaceId: string, pullNumber: number) => Promise<GithubPullRequestFiles>
  evaluate: (input: ImpactEvaluationWorkerInput) => Promise<PullRequestImpactEvaluation>
}

const EMPTY_SNAPSHOT: AelSpecSnapshot = {
  components: [],
  bindings: [],
  uses: [],
  invariants: [],
  flows: [],
}

export function createImpactService(dependencies: ImpactServiceDependencies): ImpactService {
  return {
    evaluatePullRequest: async (workspaceId, pullNumber) => {
      const workspace = dependencies.findWorkspace(workspaceId)
      if (!workspace) {
        throw new WorkspaceNotFoundError(workspaceId)
      }
      const [spec, pullFiles] = await Promise.all([
        dependencies.getSpec(workspaceId),
        dependencies.getPullRequestFiles(workspaceId, pullNumber),
      ])
      const snapshot = spec.status === 'ready' && spec.snapshot ? spec.snapshot : EMPTY_SNAPSHOT
      const files: PullRequestImpactFile[] = pullFiles.files.map((file) => ({
        filename: file.filename,
        previousFilename: file.previousFilename,
        status: file.status,
        additions: file.additions,
        deletions: file.deletions,
      }))
      const evaluation = await dependencies.evaluate({
        rootPath: workspace.localPath,
        snapshot,
        files,
      })
      return {
        workspaceId,
        pullNumber,
        exceedsFileLimit: pullFiles.exceedsFileLimit,
        impactedComponents: evaluation.impactedComponents,
        unmappedFiles: evaluation.unmappedFiles,
      }
    },
  }
}
