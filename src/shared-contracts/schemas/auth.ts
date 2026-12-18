import { z } from 'zod'
import { GITHUB_AUTH_METHODS, GITHUB_PAT_STORAGES } from '../domain/auth'

export const githubAuthStatusSchema = z.strictObject({
  authenticated: z.boolean(),
  method: z.enum(GITHUB_AUTH_METHODS),
  keyringAvailable: z.boolean(),
  pat: z.strictObject({
    configured: z.boolean(),
    storage: z.enum(GITHUB_PAT_STORAGES).nullable(),
  }),
  ghCli: z.strictObject({
    available: z.boolean(),
    authenticated: z.boolean(),
  }),
})

export const setGithubPatInputSchema = z.strictObject({
  token: z
    .string()
    .trim()
    .min(1)
    .max(4096)
    .refine((value) => !/\s/.test(value), 'Token must not contain whitespace'),
})
