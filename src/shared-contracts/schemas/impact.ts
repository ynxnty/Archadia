import { z } from 'zod'
import { aelSpecSnapshotSchema } from './ael'

export const pullRequestImpactFileSchema = z.strictObject({
  filename: z.string().min(1),
  previousFilename: z.string().min(1).nullable(),
  status: z.string().min(1),
  additions: z.number().int().nonnegative(),
  deletions: z.number().int().nonnegative(),
})

export const impactedComponentImpactSchema = z.strictObject({
  componentId: z.string().min(1),
  fileCount: z.number().int().nonnegative(),
  additions: z.number().int().nonnegative(),
  deletions: z.number().int().nonnegative(),
  files: z.array(pullRequestImpactFileSchema),
})

export const pullRequestImpactEvaluationSchema = z.strictObject({
  impactedComponents: z.array(impactedComponentImpactSchema),
  unmappedFiles: z.array(pullRequestImpactFileSchema),
})

export const workerImpactEvaluateInputSchema = z.strictObject({
  rootPath: z.string().min(1).max(4096),
  snapshot: aelSpecSnapshotSchema,
  files: z.array(pullRequestImpactFileSchema),
})

export const impactPullRequestInputSchema = z.strictObject({
  id: z.string().min(1),
  number: z.number().int().positive(),
})

export const pullRequestImpactResultSchema = pullRequestImpactEvaluationSchema.extend({
  workspaceId: z.string().min(1),
  pullNumber: z.number().int().positive(),
  exceedsFileLimit: z.boolean(),
})
