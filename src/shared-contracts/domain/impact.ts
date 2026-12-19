export interface PullRequestImpactFile {
  filename: string
  previousFilename: string | null
  status: string
  additions: number
  deletions: number
}

export interface ImpactedComponentImpact {
  componentId: string
  fileCount: number
  additions: number
  deletions: number
  files: PullRequestImpactFile[]
}

export interface PullRequestImpactEvaluation {
  impactedComponents: ImpactedComponentImpact[]
  unmappedFiles: PullRequestImpactFile[]
}

export interface PullRequestImpactResult extends PullRequestImpactEvaluation {
  workspaceId: string
  pullNumber: number
  exceedsFileLimit: boolean
}
