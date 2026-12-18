import { z } from 'zod'
import {
  GITHUB_ITEM_STATES,
  GITHUB_PULL_REQUEST_FILE_LIMIT,
  GITHUB_SYNC_STATUSES,
} from '../domain/github'

export const githubIssueSchema = z.strictObject({
  number: z.number().int().positive(),
  title: z.string(),
  state: z.enum(GITHUB_ITEM_STATES),
  body: z.string(),
  labels: z.array(z.string()),
  authorLogin: z.string(),
  htmlUrl: z.string().min(1),
  closedAt: z.string().min(1).nullable(),
  updatedAt: z.string().min(1).nullable(),
})

export const githubPullRequestSchema = z.strictObject({
  number: z.number().int().positive(),
  title: z.string(),
  state: z.enum(GITHUB_ITEM_STATES),
  body: z.string(),
  authorLogin: z.string(),
  headRef: z.string(),
  baseRef: z.string(),
  additions: z.number().int().nonnegative(),
  deletions: z.number().int().nonnegative(),
  changedFiles: z.number().int().nonnegative(),
  htmlUrl: z.string().min(1),
  closedAt: z.string().min(1).nullable(),
  mergedAt: z.string().min(1).nullable(),
  updatedAt: z.string().min(1).nullable(),
})

export const githubWorkspaceSyncResultSchema = z.strictObject({
  workspaceId: z.string().min(1),
  status: z.enum(GITHUB_SYNC_STATUSES),
  attemptedAt: z.string().min(1),
  lastSyncedAt: z.string().min(1).nullable(),
})

export const githubWorkspaceItemsSchema = z.strictObject({
  workspaceId: z.string().min(1),
  issues: z.array(githubIssueSchema),
  pullRequests: z.array(githubPullRequestSchema),
  lastSyncedAt: z.string().min(1).nullable(),
  lastSyncStatus: z.enum(GITHUB_SYNC_STATUSES).nullable(),
  offline: z.boolean(),
  rateLimited: z.boolean(),
})

export const githubWorkspaceOpenPullRequestCountSchema = z.strictObject({
  workspaceId: z.string().min(1),
  openPullRequestCount: z.number().int().nonnegative(),
})

export const githubWorkspaceOpenPullRequestCountsSchema = z.array(
  githubWorkspaceOpenPullRequestCountSchema,
)

export const setActiveWorkspaceInputSchema = z.strictObject({
  id: z.string().min(1).nullable(),
})

export const setActiveWorkspaceOutputSchema = z.strictObject({
  id: z.string().min(1).nullable(),
})

export const githubPullRequestFilesInputSchema = z.strictObject({
  id: z.string().min(1),
  number: z.number().int().positive(),
})

export const githubPullFileSchema = z.strictObject({
  filename: z.string().min(1),
  previousFilename: z.string().min(1).nullable(),
  status: z.string().min(1),
  additions: z.number().int().nonnegative(),
  deletions: z.number().int().nonnegative(),
  changes: z.number().int().nonnegative(),
})

export const githubPullRequestFilesSchema = z.strictObject({
  workspaceId: z.string().min(1),
  pullNumber: z.number().int().positive(),
  files: z.array(githubPullFileSchema).max(GITHUB_PULL_REQUEST_FILE_LIMIT),
  exceedsFileLimit: z.boolean(),
})

export const githubIssueDetailInputSchema = z.strictObject({
  id: z.string().min(1),
  number: z.number().int().positive(),
})

export const githubIssueDetailSchema = z.strictObject({
  number: z.number().int().positive(),
  title: z.string(),
  state: z.enum(GITHUB_ITEM_STATES),
  body: z.string(),
  labels: z.array(z.string()),
  authorLogin: z.string(),
  assignees: z.array(z.string()),
  htmlUrl: z.string().min(1),
  closedAt: z.string().min(1).nullable(),
  updatedAt: z.string().min(1).nullable(),
})
