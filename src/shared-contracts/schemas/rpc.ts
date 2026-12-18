import { z } from 'zod'

export const emptyInputSchema = z.strictObject({}).optional()

export const appVersionOutputSchema = z.string().min(1)

export const workerPingOutputSchema = z.strictObject({
  ok: z.literal(true),
})

export const workerUnavailableErrorDataSchema = z.strictObject({
  reason: z.string().min(1).max(200),
})
