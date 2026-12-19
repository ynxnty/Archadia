import { z } from 'zod'
import { GRAPH_LAYOUT_MODES } from '../domain/graph'

export const graphLayoutPointSchema = z.strictObject({
  x: z.number().finite(),
  y: z.number().finite(),
})

export const graphLayoutNodeSchema = z.strictObject({
  componentId: z.string().min(1),
  x: z.number().finite(),
  y: z.number().finite(),
  width: z.number().positive(),
  height: z.number().positive(),
  parentId: z.string().min(1).nullable(),
})

export const graphLayoutEdgeSchema = z.strictObject({
  id: z.string().min(1),
  sourceComponentId: z.string().min(1),
  targetComponentId: z.string().min(1),
  points: z.array(graphLayoutPointSchema).min(2),
})

export const graphLayoutComputationSchema = z.strictObject({
  nodes: z.array(graphLayoutNodeSchema),
  edges: z.array(graphLayoutEdgeSchema),
})

export const graphLayoutResultSchema = graphLayoutComputationSchema.extend({
  workspaceId: z.string().min(1),
  mode: z.enum(GRAPH_LAYOUT_MODES),
  graphHash: z.string().min(1),
  hasFlow: z.boolean(),
})

export const graphLayoutInputSchema = z.strictObject({
  id: z.string().min(1),
  mode: z.enum(GRAPH_LAYOUT_MODES),
})

export const setNodePositionInputSchema = z.strictObject({
  id: z.string().min(1),
  mode: z.enum(GRAPH_LAYOUT_MODES),
  componentId: z.string().min(1),
  x: z.number().finite(),
  y: z.number().finite(),
})

export const graphLayoutComputationInputSchema = z.strictObject({
  components: z.array(
    z.strictObject({
      id: z.string().min(1),
      parent: z.string().min(1).nullable(),
    }),
  ),
  edges: z.array(
    z.strictObject({
      sourceComponentId: z.string().min(1),
      targetComponentId: z.string().min(1),
    }),
  ),
})
