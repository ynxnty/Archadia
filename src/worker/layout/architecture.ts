import {
  GRAPH_LAYOUT_NODE_HEIGHT,
  GRAPH_LAYOUT_NODE_WIDTH,
  type GraphLayoutComputation,
  type GraphLayoutComputationInput,
  type GraphLayoutEdge,
  type GraphLayoutNode,
  type GraphLayoutPoint,
} from '@shared-contracts/domain'
import ELK, { type ElkExtendedEdge, type ElkNode } from 'elkjs/lib/elk.bundled.js'

export const GRAPH_LAYOUT_OPTIONS = {
  'elk.algorithm': 'layered',
  'elk.direction': 'RIGHT',
  'elk.edgeRouting': 'ORTHOGONAL',
  'elk.hierarchyHandling': 'INCLUDE_CHILDREN',
  'elk.layered.nodePlacement.strategy': 'NETWORK_SIMPLEX',
  'elk.spacing.nodeNode': '40',
  'elk.spacing.edgeNode': '24',
  'elk.spacing.edgeEdge': '16',
  'elk.layered.spacing.nodeNodeBetweenLayers': '80',
  'elk.layered.spacing.edgeNodeBetweenLayers': '24',
  'elk.layered.spacing.edgeEdgeBetweenLayers': '16',
} as const

const PARENT_PADDING = '[top=48,left=16,bottom=16,right=16]'

interface PreparedComponent {
  id: string
  parentId: string | null
}

interface PreparedEdge {
  id: string
  sourceComponentId: string
  targetComponentId: string
}

interface PositionedNode {
  node: GraphLayoutNode
  x: number
  y: number
}

const elk = new ELK()

function hasParentCycle(
  componentId: string,
  parentById: ReadonlyMap<string, string | null>,
): boolean {
  const seen = new Set<string>([componentId])
  let current = parentById.get(componentId) ?? null
  while (current !== null) {
    if (seen.has(current)) {
      return true
    }
    seen.add(current)
    current = parentById.get(current) ?? null
  }
  return false
}

function prepareInput(input: GraphLayoutComputationInput): {
  components: PreparedComponent[]
  edges: PreparedEdge[]
} {
  const componentMap = new Map<string, string | null>()
  for (const component of input.components) {
    if (!componentMap.has(component.id)) {
      componentMap.set(component.id, component.parent)
    }
  }
  const componentIds = [...componentMap.keys()].sort((left, right) => left.localeCompare(right))
  const known = new Set(componentIds)

  const components: PreparedComponent[] = componentIds.map((id) => {
    const requestedParent = componentMap.get(id) ?? null
    const parentId =
      requestedParent !== null &&
      requestedParent !== id &&
      known.has(requestedParent) &&
      !hasParentCycle(id, componentMap)
        ? requestedParent
        : null
    return { id, parentId }
  })

  const sortedEdges = input.edges
    .filter((edge) => known.has(edge.sourceComponentId) && known.has(edge.targetComponentId))
    .map((edge, index) => ({ edge, index }))
    .sort((left, right) => {
      const source = left.edge.sourceComponentId.localeCompare(right.edge.sourceComponentId)
      if (source !== 0) {
        return source
      }
      const target = left.edge.targetComponentId.localeCompare(right.edge.targetComponentId)
      if (target !== 0) {
        return target
      }
      return left.index - right.index
    })
    .map(({ edge }) => ({
      sourceComponentId: edge.sourceComponentId,
      targetComponentId: edge.targetComponentId,
    }))

  const pairCounts = new Map<string, number>()
  const edges: PreparedEdge[] = sortedEdges.map((edge) => {
    const baseId = `${edge.sourceComponentId}->${edge.targetComponentId}`
    const count = (pairCounts.get(baseId) ?? 0) + 1
    pairCounts.set(baseId, count)
    return {
      id: count === 1 ? baseId : `${baseId}#${count}`,
      ...edge,
    }
  })

  return { components, edges }
}

function buildElkGraph(
  components: readonly PreparedComponent[],
  edges: readonly PreparedEdge[],
): ElkNode {
  const childrenById = new Map<string, ElkNode>()
  const childIdsByParent = new Map<string | null, string[]>()

  for (const component of components) {
    const node: ElkNode = {
      id: component.id,
      width: GRAPH_LAYOUT_NODE_WIDTH,
      height: GRAPH_LAYOUT_NODE_HEIGHT,
      layoutOptions: { 'elk.padding': PARENT_PADDING },
    }
    childrenById.set(component.id, node)
    const list = childIdsByParent.get(component.parentId) ?? []
    list.push(component.id)
    childIdsByParent.set(component.parentId, list)
  }

  for (const component of components) {
    if (component.parentId === null) {
      continue
    }
    const parent = childrenById.get(component.parentId)
    const child = childrenById.get(component.id)
    if (!parent || !child) {
      continue
    }
    const children = parent.children ?? []
    children.push(child)
    parent.children = children
  }

  const rootChildren = (childIdsByParent.get(null) ?? [])
    .map((id) => childrenById.get(id))
    .filter((node): node is ElkNode => node !== undefined)

  const elkEdges: ElkExtendedEdge[] = edges.map((edge) => ({
    id: edge.id,
    sources: [edge.sourceComponentId],
    targets: [edge.targetComponentId],
  }))

  return {
    id: 'root',
    layoutOptions: { ...GRAPH_LAYOUT_OPTIONS },
    children: rootChildren,
    edges: elkEdges,
  }
}

function toPoint(point: { x?: number; y?: number } | undefined): GraphLayoutPoint {
  return { x: point?.x ?? 0, y: point?.y ?? 0 }
}

function addPoint(point: GraphLayoutPoint, offset: GraphLayoutPoint): GraphLayoutPoint {
  return { x: point.x + offset.x, y: point.y + offset.y }
}

const ORTHOGONAL_SNAP_TOLERANCE = 1

function orthogonalizePoints(points: GraphLayoutPoint[]): GraphLayoutPoint[] {
  const result = points.map((point) => ({ ...point }))
  for (let index = 0; index < result.length - 1; index += 1) {
    const current = result[index]
    const next = result[index + 1]
    if (!current || !next) {
      continue
    }
    const dx = next.x - current.x
    const dy = next.y - current.y
    if (dx === 0 || dy === 0) {
      continue
    }
    const absDx = Math.abs(dx)
    const absDy = Math.abs(dy)
    if (Math.min(absDx, absDy) > ORTHOGONAL_SNAP_TOLERANCE) {
      continue
    }
    if (absDx >= absDy) {
      next.y = current.y
    } else {
      next.x = current.x
    }
  }
  return result
}

function edgePoints(
  edge: ElkExtendedEdge,
  containerOffset: GraphLayoutPoint,
  fallback: { source: PositionedNode | undefined; target: PositionedNode | undefined },
): GraphLayoutPoint[] {
  const points: GraphLayoutPoint[] = []
  for (const section of edge.sections ?? []) {
    const coordinates = [section.startPoint, ...(section.bendPoints ?? []), section.endPoint].map(
      (point) => addPoint(toPoint(point), containerOffset),
    )
    for (const point of coordinates) {
      const last = points[points.length - 1]
      if (!last || last.x !== point.x || last.y !== point.y) {
        points.push(point)
      }
    }
  }
  if (points.length >= 2) {
    return orthogonalizePoints(points)
  }
  if (fallback.source && fallback.target) {
    return [
      {
        x: fallback.source.x + fallback.source.node.width,
        y: fallback.source.y + fallback.source.node.height / 2,
      },
      {
        x: fallback.target.x,
        y: fallback.target.y + fallback.target.node.height / 2,
      },
    ]
  }
  return [
    { x: containerOffset.x, y: containerOffset.y },
    { x: containerOffset.x, y: containerOffset.y },
  ]
}

function collectNodes(
  children: readonly ElkNode[],
  parentId: string | null,
  parentOffset: GraphLayoutPoint,
  positioned: Map<string, PositionedNode>,
): GraphLayoutNode[] {
  const nodes: GraphLayoutNode[] = []
  for (const child of children) {
    const relativeX = child.x ?? 0
    const relativeY = child.y ?? 0
    const absoluteX = parentOffset.x + relativeX
    const absoluteY = parentOffset.y + relativeY
    const node: GraphLayoutNode = {
      componentId: child.id,
      x: absoluteX,
      y: absoluteY,
      width: child.width ?? GRAPH_LAYOUT_NODE_WIDTH,
      height: child.height ?? GRAPH_LAYOUT_NODE_HEIGHT,
      parentId,
    }
    nodes.push(node)
    positioned.set(child.id, { node, x: absoluteX, y: absoluteY })
    if (child.children && child.children.length > 0) {
      nodes.push(
        ...collectNodes(child.children, child.id, { x: absoluteX, y: absoluteY }, positioned),
      )
    }
  }
  return nodes
}

export async function computeArchitectureLayout(
  input: GraphLayoutComputationInput,
): Promise<GraphLayoutComputation> {
  const prepared = prepareInput(input)
  if (prepared.components.length === 0) {
    return { nodes: [], edges: [] }
  }

  const graph = buildElkGraph(prepared.components, prepared.edges)
  const layout = await elk.layout(graph)
  const positioned = new Map<string, PositionedNode>()
  const nodes = collectNodes(layout.children ?? [], null, { x: 0, y: 0 }, positioned)
  const edgeById = new Map(prepared.edges.map((edge) => [edge.id, edge]))

  const edges: GraphLayoutEdge[] = (layout.edges ?? [])
    .map((layoutEdge) => {
      const definition = edgeById.get(layoutEdge.id)
      if (!definition) {
        return undefined
      }
      const container =
        layoutEdge.container && layoutEdge.container !== 'root'
          ? positioned.get(layoutEdge.container)
          : undefined
      const containerOffset = container ? { x: container.x, y: container.y } : { x: 0, y: 0 }
      const points = edgePoints(layoutEdge, containerOffset, {
        source: positioned.get(definition.sourceComponentId),
        target: positioned.get(definition.targetComponentId),
      })
      const edge: GraphLayoutEdge = {
        id: definition.id,
        sourceComponentId: definition.sourceComponentId,
        targetComponentId: definition.targetComponentId,
        points,
      }
      return edge
    })
    .filter((edge): edge is GraphLayoutEdge => edge !== undefined)
    .sort((left, right) => left.id.localeCompare(right.id))

  return { nodes, edges }
}
