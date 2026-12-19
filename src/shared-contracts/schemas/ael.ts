import { z } from 'zod'
import { AEL_SPEC_STATUSES, AEL_STATUS_STATES } from '../domain/ael'

export const aelVersionOutputSchema = z.string().regex(/^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/)

export const aelLoadSpecInputSchema = z.strictObject({
  rootPath: z.string().min(1).max(4096),
})

export const aelComponentSchema = z.strictObject({
  id: z.string().min(1),
  title: z.string(),
  statement: z.string(),
  description: z.string().nullable(),
  parent: z.string().min(1).nullable(),
  external: z.boolean(),
  runtime: z.string().nullable(),
  visibility: z.string().nullable(),
  forbids: z.array(z.string()),
})

export const aelImplBindingSchema = z.strictObject({
  componentId: z.string().min(1),
  owns: z.array(z.string()),
  packages: z.array(z.string()),
  ownPurposes: z.record(z.string(), z.string()),
})

export const aelComponentUseSchema = z.strictObject({
  sourceComponentId: z.string().min(1),
  targetComponentId: z.string().min(1),
  purpose: z.string().nullable(),
  via: z.array(z.string()),
})

export const aelInvariantSchema = z.strictObject({
  id: z.string().min(1),
  title: z.string(),
  statement: z.string(),
  category: z.string().nullable(),
  scope: z.array(z.string()),
})

export const aelFlowTargetSchema = z.strictObject({
  kind: z.string().min(1),
  id: z.string(),
})

export const aelFlowStepSchema = z.strictObject({
  target: aelFlowTargetSchema,
  action: z.string().nullable(),
})

export const aelFlowSchema = z.strictObject({
  id: z.string().min(1),
  title: z.string(),
  statement: z.string(),
  description: z.string().nullable(),
  mode: z.string().min(1),
  trigger: aelFlowTargetSchema.nullable(),
  steps: z.array(aelFlowStepSchema),
  preserves: z.array(z.string()),
})

export const aelSpecSnapshotSchema = z.strictObject({
  components: z.array(aelComponentSchema),
  bindings: z.array(aelImplBindingSchema),
  uses: z.array(aelComponentUseSchema),
  invariants: z.array(aelInvariantSchema),
  flows: z.array(aelFlowSchema),
})

export const aelSpecLoadResultSchema = z.strictObject({
  status: z.enum(AEL_SPEC_STATUSES),
  aelVersion: z.string().min(1).nullable(),
  supportedVersion: aelVersionOutputSchema,
  errorCode: z.string().min(1).nullable(),
  errorMessage: z.string().min(1).nullable(),
  snapshot: aelSpecSnapshotSchema.nullable(),
})

export const aelSpecViewSchema = z.strictObject({
  workspaceId: z.string().min(1),
  status: z.enum(AEL_SPEC_STATUSES),
  aelVersion: z.string().min(1).nullable(),
  supportedVersion: aelVersionOutputSchema,
  errorCode: z.string().min(1).nullable(),
  errorMessage: z.string().min(1).nullable(),
  loadedAt: z.string().min(1),
  snapshot: aelSpecSnapshotSchema.nullable(),
})

export const aelStatusCheckResultSchema = z.strictObject({
  status: z.enum(AEL_STATUS_STATES),
  violationCount: z.number().int().nonnegative(),
  aelVersion: z.string().min(1).nullable(),
  supportedVersion: aelVersionOutputSchema,
  errorCode: z.string().min(1).nullable(),
  errorMessage: z.string().min(1).nullable(),
})

export const aelStatusViewSchema = aelStatusCheckResultSchema.extend({
  workspaceId: z.string().min(1),
  checkedAt: z.string().min(1),
})
