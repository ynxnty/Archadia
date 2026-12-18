import { z } from 'zod'
import { WATCH_EVENT_KINDS } from '../domain/watch'

export const workspaceSchema = z.strictObject({
  id: z.string().min(1),
  localPath: z.string().min(1),
  name: z.string().min(1),
  owner: z.string().min(1).nullable(),
  issueIntegrationEnabled: z.boolean(),
  createdAt: z.string().min(1),
  lastOpenedAt: z.string().min(1),
})

export const registerWorkspaceInputSchema = z.strictObject({
  path: z.string().trim().min(1).max(4096),
})

export const registerWorkspaceOutputSchema = z.strictObject({
  workspace: workspaceSchema,
  normalized: z.boolean(),
  alreadyRegistered: z.boolean(),
})

export const listWorkspacesOutputSchema = z.array(workspaceSchema)

export const removeWorkspaceInputSchema = z.strictObject({
  id: z.string().min(1),
})

export const removeWorkspaceOutputSchema = z.strictObject({
  removed: z.boolean(),
})

export const pickFolderOutputSchema = z.strictObject({
  path: z.string().min(1).nullable(),
})

export const workspaceIdInputSchema = z.strictObject({
  id: z.string().min(1),
})

export const currentBranchOutputSchema = z.strictObject({
  branch: z.string().min(1).nullable(),
})

export const workspaceWatchEventSchema = z.strictObject({
  workspaceId: z.string().min(1),
  kind: z.enum(WATCH_EVENT_KINDS),
})
