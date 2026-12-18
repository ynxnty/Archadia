import { z } from 'zod'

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
