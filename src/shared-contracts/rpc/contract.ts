import { type ContractRouterClient, oc } from '@orpc/contract'
import { RPC_ERROR_CODES } from '../domain/errors'
import { appearanceSettingsSchema } from '../schemas/appearance'
import {
  appVersionOutputSchema,
  emptyInputSchema,
  workerPingOutputSchema,
  workerUnavailableErrorDataSchema,
} from '../schemas/rpc'

const base = oc.errors({
  [RPC_ERROR_CODES.WORKER_UNAVAILABLE]: {
    message: 'The background worker is unavailable',
    data: workerUnavailableErrorDataSchema,
  },
})

export const appContract = {
  app: {
    version: base.input(emptyInputSchema).output(appVersionOutputSchema),
    appearance: {
      get: base.input(emptyInputSchema).output(appearanceSettingsSchema),
      set: base.input(appearanceSettingsSchema).output(appearanceSettingsSchema),
    },
  },
} as const

export const workerContract = {
  runtime: {
    ping: base.output(workerPingOutputSchema),
  },
} as const

export type AppRpcContract = typeof appContract
export type WorkerRpcContract = typeof workerContract
export type AppRpcClient = ContractRouterClient<AppRpcContract>
export type WorkerRpcClient = ContractRouterClient<WorkerRpcContract>
