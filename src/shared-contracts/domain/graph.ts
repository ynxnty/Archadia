export const GRAPH_LAYOUT_MODES = ['architecture', 'dataflow'] as const

export type GraphLayoutMode = (typeof GRAPH_LAYOUT_MODES)[number]

export const GRAPH_LAYOUT_ENGINE = 'elkjs@0.12.2/architecture-v2'
export const GRAPH_LAYOUT_NODE_WIDTH = 250
export const GRAPH_LAYOUT_NODE_HEIGHT = 124

export interface GraphLayoutPoint {
  x: number
  y: number
}

export interface GraphLayoutNode {
  componentId: string
  x: number
  y: number
  width: number
  height: number
  parentId: string | null
}

export interface GraphLayoutEdge {
  id: string
  sourceComponentId: string
  targetComponentId: string
  points: GraphLayoutPoint[]
}

export interface GraphLayoutComputation {
  nodes: GraphLayoutNode[]
  edges: GraphLayoutEdge[]
}

export interface GraphLayoutResult extends GraphLayoutComputation {
  workspaceId: string
  mode: GraphLayoutMode
  graphHash: string
  hasFlow: boolean
}

export interface GraphLayoutComponentInput {
  id: string
  parent: string | null
}

export interface GraphLayoutEdgeInput {
  sourceComponentId: string
  targetComponentId: string
}

export interface GraphLayoutComputationInput {
  components: GraphLayoutComponentInput[]
  edges: GraphLayoutEdgeInput[]
}
