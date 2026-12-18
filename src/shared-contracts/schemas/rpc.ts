import { z } from 'zod'
import { NOT_A_GIT_REPOSITORY_REASONS } from '../domain/workspace'

export const emptyInputSchema = z.strictObject({}).optional()

export const appVersionOutputSchema = z.string().min(1)

export const workerPingOutputSchema = z.strictObject({
  ok: z.literal(true),
})

export const workerUnavailableErrorDataSchema = z.strictObject({
  reason: z.string().min(1).max(200),
})

export const notAGitRepositoryErrorDataSchema = z.strictObject({
  reason: z.enum(NOT_A_GIT_REPOSITORY_REASONS),
})

export const workspaceNotFoundErrorDataSchema = z.strictObject({
  workspaceId: z.string().min(1),
})

export const invalidAdrDirectoryErrorDataSchema = z.strictObject({
  reason: z.enum(['outside-workspace']),
})

export const adrNotFoundErrorDataSchema = z.strictObject({
  workspaceId: z.string().min(1),
  adrId: z.string().min(1),
})

export const githubRequestFailedErrorDataSchema = z.strictObject({
  kind: z.enum(['rate-limited', 'offline', 'error', 'unavailable']),
  status: z.number().int().nullable(),
  retryAt: z.string().min(1).nullable(),
})

export const disallowedExternalUrlErrorDataSchema = z.strictObject({
  reason: z.enum(['invalid-url', 'not-github-com']),
})

export const openExternalUrlInputSchema = z.strictObject({
  url: z.string().trim().min(1).max(4096),
})

export const openExternalUrlOutputSchema = z.strictObject({
  url: z.string().min(1),
  opened: z.literal(true),
})
