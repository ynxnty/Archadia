import { type ContractRouterClient, eventIterator, oc } from '@orpc/contract'
import { RPC_ERROR_CODES } from '../domain/errors'
import {
  adrComponentsInputSchema,
  adrComponentsOutputSchema,
  adrDetailInputSchema,
  adrDetailSchema,
  adrDirectoryInfoSchema,
  adrListOutputSchema,
  adrParseDocumentsInputSchema,
  adrParseDocumentsOutputSchema,
  componentAdrsInputSchema,
  componentAdrsOutputSchema,
  setAdrDirectoryInputSchema,
} from '../schemas/adr'
import {
  aelLoadSpecInputSchema,
  aelSpecLoadResultSchema,
  aelSpecViewSchema,
  aelStatusCheckResultSchema,
  aelStatusViewSchema,
  aelVersionOutputSchema,
} from '../schemas/ael'
import { appearanceSettingsSchema } from '../schemas/appearance'
import { githubAuthStatusSchema, setGithubPatInputSchema } from '../schemas/auth'
import {
  githubIssueDetailInputSchema,
  githubIssueDetailSchema,
  githubPullRequestFilesInputSchema,
  githubPullRequestFilesSchema,
  githubWorkspaceItemsSchema,
  githubWorkspaceOpenPullRequestCountsSchema,
  githubWorkspaceSyncResultSchema,
  setActiveWorkspaceInputSchema,
  setActiveWorkspaceOutputSchema,
} from '../schemas/github'
import {
  graphLayoutComputationInputSchema,
  graphLayoutComputationSchema,
  graphLayoutInputSchema,
  graphLayoutResultSchema,
  setNodePositionInputSchema,
} from '../schemas/graph'
import {
  impactPullRequestInputSchema,
  pullRequestImpactEvaluationSchema,
  pullRequestImpactResultSchema,
  workerImpactEvaluateInputSchema,
} from '../schemas/impact'
import { workspaceLinksResultSchema } from '../schemas/links'
import {
  adrNotFoundErrorDataSchema,
  appVersionOutputSchema,
  disallowedExternalUrlErrorDataSchema,
  emptyInputSchema,
  githubRequestFailedErrorDataSchema,
  invalidAdrDirectoryErrorDataSchema,
  notAGitRepositoryErrorDataSchema,
  openExternalUrlInputSchema,
  openExternalUrlOutputSchema,
  workerPingOutputSchema,
  workerUnavailableErrorDataSchema,
  workspaceNotFoundErrorDataSchema,
} from '../schemas/rpc'
import { searchQueryInputSchema, searchQueryResultSchema } from '../schemas/search'
import { checkForUpdatesInputSchema, updateCheckResultSchema } from '../schemas/update'
import { workerWatchEventSchema, workerWatchInputSchema } from '../schemas/watcher'
import {
  currentBranchOutputSchema,
  listWorkspacesOutputSchema,
  pickFolderOutputSchema,
  registerWorkspaceInputSchema,
  registerWorkspaceOutputSchema,
  removeWorkspaceInputSchema,
  removeWorkspaceOutputSchema,
  workspaceIdInputSchema,
  workspaceWatchEventSchema,
} from '../schemas/workspace'

const base = oc.errors({
  [RPC_ERROR_CODES.WORKER_UNAVAILABLE]: {
    message: 'The background worker is unavailable',
    data: workerUnavailableErrorDataSchema,
  },
  [RPC_ERROR_CODES.NOT_A_GIT_REPOSITORY]: {
    message: 'The specified path is not a Git repository',
    data: notAGitRepositoryErrorDataSchema,
  },
  [RPC_ERROR_CODES.WORKSPACE_NOT_FOUND]: {
    message: 'The specified workspace was not found',
    data: workspaceNotFoundErrorDataSchema,
  },
  [RPC_ERROR_CODES.INVALID_ADR_DIRECTORY]: {
    message: 'The ADR directory must be inside the workspace',
    data: invalidAdrDirectoryErrorDataSchema,
  },
  [RPC_ERROR_CODES.ADR_NOT_FOUND]: {
    message: 'The specified ADR was not found',
    data: adrNotFoundErrorDataSchema,
  },
  [RPC_ERROR_CODES.GITHUB_REQUEST_FAILED]: {
    message: 'The GitHub API request failed',
    data: githubRequestFailedErrorDataSchema,
  },
  [RPC_ERROR_CODES.DISALLOWED_EXTERNAL_URL]: {
    message: 'Only github.com URLs can be opened externally',
    data: disallowedExternalUrlErrorDataSchema,
  },
})

export const appContract = {
  app: {
    version: base.input(emptyInputSchema).output(appVersionOutputSchema),
    appearance: {
      get: base.input(emptyInputSchema).output(appearanceSettingsSchema),
      set: base.input(appearanceSettingsSchema).output(appearanceSettingsSchema),
    },
    updates: {
      check: base.input(checkForUpdatesInputSchema).output(updateCheckResultSchema),
    },
  },
  workspace: {
    register: base.input(registerWorkspaceInputSchema).output(registerWorkspaceOutputSchema),
    list: base.input(emptyInputSchema).output(listWorkspacesOutputSchema),
    remove: base.input(removeWorkspaceInputSchema).output(removeWorkspaceOutputSchema),
    currentBranch: base.input(workspaceIdInputSchema).output(currentBranchOutputSchema),
    watch: base.input(workspaceIdInputSchema).output(eventIterator(workspaceWatchEventSchema)),
  },
  dialog: {
    pickFolder: base.input(emptyInputSchema).output(pickFolderOutputSchema),
  },
  auth: {
    status: base.input(emptyInputSchema).output(githubAuthStatusSchema),
    setPat: base.input(setGithubPatInputSchema).output(githubAuthStatusSchema),
    removePat: base.input(emptyInputSchema).output(githubAuthStatusSchema),
  },
  impact: {
    pullRequest: base.input(impactPullRequestInputSchema).output(pullRequestImpactResultSchema),
  },
  github: {
    sync: base.input(workspaceIdInputSchema).output(githubWorkspaceSyncResultSchema),
    list: base.input(workspaceIdInputSchema).output(githubWorkspaceItemsSchema),
    openPullRequestCounts: base
      .input(emptyInputSchema)
      .output(githubWorkspaceOpenPullRequestCountsSchema),
    setActiveWorkspace: base
      .input(setActiveWorkspaceInputSchema)
      .output(setActiveWorkspaceOutputSchema),
    pullRequestFiles: base
      .input(githubPullRequestFilesInputSchema)
      .output(githubPullRequestFilesSchema),
    issueDetail: base.input(githubIssueDetailInputSchema).output(githubIssueDetailSchema),
  },
  external: {
    openUrl: base.input(openExternalUrlInputSchema).output(openExternalUrlOutputSchema),
  },
  ael: {
    version: base.input(emptyInputSchema).output(aelVersionOutputSchema),
    spec: base.input(workspaceIdInputSchema).output(aelSpecViewSchema),
    refresh: base.input(workspaceIdInputSchema).output(aelSpecViewSchema),
    status: base.input(workspaceIdInputSchema).output(aelStatusViewSchema),
  },
  graph: {
    layout: base.input(graphLayoutInputSchema).output(graphLayoutResultSchema),
    setNodePosition: base.input(setNodePositionInputSchema).output(graphLayoutResultSchema),
    resetNodePositions: base.input(graphLayoutInputSchema).output(graphLayoutResultSchema),
  },
  componentLinks: {
    adrComponents: base.input(adrComponentsInputSchema).output(adrComponentsOutputSchema),
    componentAdrs: base.input(componentAdrsInputSchema).output(componentAdrsOutputSchema),
  },
  links: {
    resolve: base.input(workspaceIdInputSchema).output(workspaceLinksResultSchema),
  },
  search: {
    query: base.input(searchQueryInputSchema).output(searchQueryResultSchema),
  },
  adr: {
    directory: base.input(workspaceIdInputSchema).output(adrDirectoryInfoSchema),
    setDirectory: base.input(setAdrDirectoryInputSchema).output(adrDirectoryInfoSchema),
    list: base.input(workspaceIdInputSchema).output(adrListOutputSchema),
    detail: base.input(adrDetailInputSchema).output(adrDetailSchema),
  },
} as const

export const workerContract = {
  runtime: {
    ping: base.output(workerPingOutputSchema),
  },
  ael: {
    version: base.input(emptyInputSchema).output(aelVersionOutputSchema),
    loadSpec: base.input(aelLoadSpecInputSchema).output(aelSpecLoadResultSchema),
    check: base.input(aelLoadSpecInputSchema).output(aelStatusCheckResultSchema),
  },
  adr: {
    parseDocuments: base.input(adrParseDocumentsInputSchema).output(adrParseDocumentsOutputSchema),
  },
  layout: {
    computeArchitecture: base
      .input(graphLayoutComputationInputSchema)
      .output(graphLayoutComputationSchema),
  },
  impact: {
    evaluate: base.input(workerImpactEvaluateInputSchema).output(pullRequestImpactEvaluationSchema),
  },
  watcher: {
    watch: base.input(workerWatchInputSchema).output(eventIterator(workerWatchEventSchema)),
  },
} as const

export type AppRpcContract = typeof appContract
export type WorkerRpcContract = typeof workerContract
export type AppRpcClient = ContractRouterClient<AppRpcContract>
export type WorkerRpcClient = ContractRouterClient<WorkerRpcContract>
