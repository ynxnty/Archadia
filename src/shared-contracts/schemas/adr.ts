import { z } from 'zod'
import { ADR_FORMATS } from '../domain/adr'

export const adrConsequencesSchema = z.strictObject({
  positive: z.array(z.string()),
  tradeoffs: z.array(z.string()),
})

export const adrSequenceActorSchema = z.strictObject({
  id: z.string().min(1),
  label: z.string(),
})

export const adrSequenceStepSchema = z.strictObject({
  from: z.string().min(1),
  to: z.string().min(1),
  label: z.string(),
})

export const adrSequenceDiagramSchema = z.strictObject({
  actors: z.array(adrSequenceActorSchema),
  steps: z.array(adrSequenceStepSchema),
})

export const adrDiagramBlockSchema = z.strictObject({
  index: z.number().int().nonnegative(),
  kind: z.enum(['sequence', 'other']),
  source: z.string(),
  supported: z.boolean(),
  unsupportedSyntax: z.array(z.string()),
  sequence: adrSequenceDiagramSchema.nullable(),
})

export const adrParsedDocumentSchema = z.strictObject({
  title: z.string(),
  status: z.string().min(1).nullable(),
  date: z.string().min(1).nullable(),
  format: z.enum(ADR_FORMATS),
  parsed: z.boolean(),
  components: z.array(z.string()),
  context: z.string().min(1).nullable(),
  decision: z.string().min(1).nullable(),
  consequences: adrConsequencesSchema,
  diagrams: z.array(adrDiagramBlockSchema),
})

export const adrParseDocumentsInputSchema = z.strictObject({
  documents: z.array(
    z.strictObject({
      fileName: z.string().min(1),
      content: z.string(),
    }),
  ),
})

export const adrParseDocumentsOutputSchema = z.array(adrParsedDocumentSchema)

export const adrComponentWarningSchema = z.strictObject({
  code: z.literal('UNKNOWN_COMPONENT_ID'),
  componentId: z.string().min(1),
  message: z.string().min(1),
})

export const adrLinkedComponentSchema = z.strictObject({
  componentId: z.string().min(1),
  title: z.string(),
  statement: z.string(),
  parent: z.string().min(1).nullable(),
  external: z.boolean(),
})

export const adrSummarySchema = z.strictObject({
  id: z.string().regex(/^ADR-\d{4}$/),
  number: z.number().int().nonnegative(),
  fileName: z.string().min(1),
  filePath: z.string().min(1),
  title: z.string(),
  status: z.string().min(1).nullable(),
  date: z.string().min(1).nullable(),
  format: z.enum(ADR_FORMATS),
  parsed: z.boolean(),
  components: z.array(z.string()),
  componentWarnings: z.array(adrComponentWarningSchema),
})

export const adrDetailSchema = z.strictObject({
  id: z.string().regex(/^ADR-\d{4}$/),
  number: z.number().int().nonnegative(),
  fileName: z.string().min(1),
  filePath: z.string().min(1),
  title: z.string(),
  status: z.string().min(1).nullable(),
  date: z.string().min(1).nullable(),
  format: z.enum(ADR_FORMATS),
  parsed: z.boolean(),
  components: z.array(z.string()),
  componentWarnings: z.array(adrComponentWarningSchema),
  content: z.string(),
  context: z.string().min(1).nullable(),
  decision: z.string().min(1).nullable(),
  consequences: adrConsequencesSchema,
  diagrams: z.array(adrDiagramBlockSchema),
})

export const adrListOutputSchema = z.strictObject({
  workspaceId: z.string().min(1),
  directory: z.string().min(1).nullable(),
  adrs: z.array(adrSummarySchema),
})

export const adrDetailInputSchema = z.strictObject({
  id: z.string().min(1),
  adrId: z.string().regex(/^ADR-\d{4}$/),
})

export const adrDirectoryInfoSchema = z.strictObject({
  workspaceId: z.string().min(1),
  configuredDirectory: z.string().min(1).nullable(),
  detectedDirectory: z.string().min(1).nullable(),
  directory: z.string().min(1).nullable(),
})

export const setAdrDirectoryInputSchema = z.strictObject({
  id: z.string().min(1),
  directory: z.string().max(4096).nullable(),
})

export const adrComponentsInputSchema = z.strictObject({
  id: z.string().min(1),
  adrId: z.string().min(1),
})

export const adrComponentsOutputSchema = z.strictObject({
  workspaceId: z.string().min(1),
  adrId: z.string().min(1),
  components: z.array(adrLinkedComponentSchema),
  warnings: z.array(adrComponentWarningSchema),
})

export const componentAdrsInputSchema = z.strictObject({
  id: z.string().min(1),
  componentId: z.string().min(1),
})

export const componentAdrsOutputSchema = z.strictObject({
  workspaceId: z.string().min(1),
  componentId: z.string().min(1),
  adrs: z.array(adrSummarySchema),
})
