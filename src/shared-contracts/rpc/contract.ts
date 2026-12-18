import { type ContractRouterClient, oc } from '@orpc/contract'
import { RPC_ERROR_CODES } from '../domain/errors'
import { aelVersionOutputSchema } from '../schemas/ael'
import { appearanceSettingsSchema } from '../schemas/appearance'
import { githubAuthStatusSchema, setGithubPatInputSchema } from '../schemas/auth'
import {
  appVersionOutputSchema,
  emptyInputSchema,
  notAGitRepositoryErrorDataSchema,
  workerPingOutputSchema,
  workerUnavailableErrorDataSchema,
} from '../schemas/rpc'
import { checkForUpdatesInputSchema, updateCheckResultSchema } from '../schemas/update'
import {
  listWorkspacesOutputSchema,
  pickFolderOutputSchema,
  registerWorkspaceInputSchema,
  registerWorkspaceOutputSchema,
  removeWorkspaceInputSchema,
  removeWorkspaceOutputSchema,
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
  },
  dialog: {
    pickFolder: base.input(emptyInputSchema).output(pickFolderOutputSchema),
  },
  auth: {
    status: base.input(emptyInputSchema).output(githubAuthStatusSchema),
    setPat: base.input(setGithubPatInputSchema).output(githubAuthStatusSchema),
    removePat: base.input(emptyInputSchema).output(githubAuthStatusSchema),
  },
  ael: {
    version: base.input(emptyInputSchema).output(aelVersionOutputSchema),
  },
} as const

export const workerContract = {
  runtime: {
    ping: base.output(workerPingOutputSchema),
  },
  ael: {
    version: base.input(emptyInputSchema).output(aelVersionOutputSchema),
  },
} as const

export type AppRpcContract = typeof appContract
export type WorkerRpcContract = typeof workerContract
export type AppRpcClient = ContractRouterClient<AppRpcContract>
export type WorkerRpcClient = ContractRouterClient<WorkerRpcContract>
