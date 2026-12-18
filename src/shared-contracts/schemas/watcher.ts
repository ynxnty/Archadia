import { z } from 'zod'
import { WATCH_EVENT_KINDS } from '../domain/watch'

export const workerWatchInputSchema = z.strictObject({
  rootPath: z.string().min(1),
  adrDirectory: z.string().min(1).nullable(),
})

export const workerWatchEventSchema = z.strictObject({
  kind: z.enum(WATCH_EVENT_KINDS),
})
