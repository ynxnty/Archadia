import { type ContractRouterClient, eventIterator, oc } from '@orpc/contract'
import { RPC_ERROR_CODES } from '../domain/errors'
import {
  adrDetailInputSchema,
  adrDetailSchema,
  adrDirectoryInfoSchema,
  adrListOutputSchema,
  adrParseDocumentsInputSchema,
  adrParseDocumentsOutputSchema,
  setAdrDirectoryInputSchema,
} from '../schemas/adr'
import {
  aelLoadSpecInputSchema,
  aelSpecLoadResultSchema,
  aelSpecViewSchema,
  aelVersionOutputSchema,
} from '../schemas/ael'
import { appearanceSettingsSchema } from '../schemas/appearance'
import { githubAuthStatusSchema, setGithubPatInputSchema } from '../schemas/auth'
import {
  githubWorkspaceItemsSchema,
  githubWorkspaceOpenPullRequestCountsSchema,
  githubWorkspaceSyncResultSchema,
  setActiveWorkspaceInputSchema,
  setActiveWorkspaceOutputSchema,
} from '../schemas/github'
import {
  adrNotFoundErrorDataSchema,
  appVersionOutputSchema,
  emptyInputSchema,
  invalidAdrDirectoryErrorDataSchema,
  notAGitRepositoryErrorDataSchema,
  workerPingOutputSchema,
  workerUnavailableErrorDataSchema,
  workspaceNotFoundErrorDataSchema,
} from '../schemas/rpc'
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
  github: {
    sync: base.input(workspaceIdInputSchema).output(githubWorkspaceSyncResultSchema),
    list: base.input(workspaceIdInputSchema).output(githubWorkspaceItemsSchema),
    openPullRequestCounts: base
      .input(emptyInputSchema)
      .output(githubWorkspaceOpenPullRequestCountsSchema),
    setActiveWorkspace: base
      .input(setActiveWorkspaceInputSchema)
      .output(setActiveWorkspaceOutputSchema),
  },
  ael: {
    version: base.input(emptyInputSchema).output(aelVersionOutputSchema),
    spec: base.input(workspaceIdInputSchema).output(aelSpecViewSchema),
    refresh: base.input(workspaceIdInputSchema).output(aelSpecViewSchema),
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
  },
  adr: {
    parseDocuments: base.input(adrParseDocumentsInputSchema).output(adrParseDocumentsOutputSchema),
  },
  watcher: {
    watch: base.input(workerWatchInputSchema).output(eventIterator(workerWatchEventSchema)),
  },
} as const

export type AppRpcContract = typeof appContract
export type WorkerRpcContract = typeof workerContract
export type AppRpcClient = ContractRouterClient<AppRpcContract>
export type WorkerRpcClient = ContractRouterClient<WorkerRpcContract>
