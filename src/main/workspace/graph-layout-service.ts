import { createHash } from 'node:crypto'
import {
  type AelSpecView,
  GRAPH_LAYOUT_ENGINE,
  type GraphLayoutComputation,
  type GraphLayoutComputationInput,
  type GraphLayoutMode,
  type GraphLayoutNode,
  type GraphLayoutPoint,
  type GraphLayoutResult,
} from '@shared-contracts/domain'
import type { GraphLayoutCacheRepository } from '../db/repositories/graph-layout-cache'
import type { NodePositionRepository } from '../db/repositories/node-positions'

export const GRAPH_LAYOUT_CACHE_VERSION = GRAPH_LAYOUT_ENGINE

export interface GraphLayoutService {
  layout: (workspaceId: string, mode: GraphLayoutMode) => Promise<GraphLayoutResult>
  setNodePosition: (input: {
    workspaceId: string
    mode: GraphLayoutMode
    componentId: string
    x: number
    y: number
  }) => Promise<GraphLayoutResult>
  resetNodePositions: (workspaceId: string, mode: GraphLayoutMode) => Promise<GraphLayoutResult>
  clearWorkspacePositions: (workspaceId: string) => void
}

export interface GraphLayoutServiceDependencies {
  repository: GraphLayoutCacheRepository
  nodePositions: NodePositionRepository
  getSpec: (workspaceId: string) => Promise<AelSpecView>
  computeLayout: (input: GraphLayoutComputationInput) => Promise<GraphLayoutComputation>
  now?: () => Date
}

function flowStepComponentId(target: { kind: string; id: string }): string | null {
  if (target.kind === 'component') {
    return target.id
  }
  if (target.kind === 'operation') {
    const separator = target.id.indexOf('::')
    if (separator > 0) {
      return target.id.slice(0, separator)
    }
  }
  return null
}

function toDataflowLayoutInput(spec: AelSpecView): GraphLayoutComputationInput {
  const snapshot = spec.status === 'ready' ? spec.snapshot : null
  if (!snapshot || snapshot.flows.length === 0) {
    return { components: [], edges: [] }
  }
  const knownComponents = new Set(snapshot.components.map((component) => component.id))
  const nodeIds = new Set<string>()
  const edgePairs = new Map<string, { sourceComponentId: string; targetComponentId: string }>()

  for (const flow of snapshot.flows) {
    let previous: string | null = null
    for (const step of flow.steps) {
      const componentId = flowStepComponentId(step.target)
      if (!componentId || !knownComponents.has(componentId)) {
        continue
      }
      nodeIds.add(componentId)
      if (previous !== null && previous !== componentId) {
        const pairKey = `${previous}->${componentId}`
        if (!edgePairs.has(pairKey)) {
          edgePairs.set(pairKey, {
            sourceComponentId: previous,
            targetComponentId: componentId,
          })
        }
      }
      previous = componentId
    }
  }

  return {
    components: [...nodeIds]
      .sort((left, right) => left.localeCompare(right))
      .map((id) => ({
        id,
        parent: null,
      })),
    edges: [...edgePairs.values()].sort((left, right) => {
      const source = left.sourceComponentId.localeCompare(right.sourceComponentId)
      return source !== 0 ? source : left.targetComponentId.localeCompare(right.targetComponentId)
    }),
  }
}

export function toLayoutInput(
  spec: AelSpecView,
  mode: GraphLayoutMode = 'architecture',
): GraphLayoutComputationInput {
  if (mode === 'dataflow') {
    return toDataflowLayoutInput(spec)
  }
  const snapshot = spec.status === 'ready' ? spec.snapshot : null
  if (!snapshot) {
    return { components: [], edges: [] }
  }
  const componentIds = new Set(snapshot.components.map((component) => component.id))
  return {
    components: snapshot.components.map((component) => ({
      id: component.id,
      parent: component.parent,
    })),
    edges: snapshot.uses
      .filter(
        (use) => componentIds.has(use.sourceComponentId) && componentIds.has(use.targetComponentId),
      )
      .map((use) => ({
        sourceComponentId: use.sourceComponentId,
        targetComponentId: use.targetComponentId,
      })),
  }
}

export function layoutInputHash(input: GraphLayoutComputationInput, mode: GraphLayoutMode): string {
  const components = [...input.components]
    .map((component) => ({ id: component.id, parent: component.parent }))
    .sort((left, right) => left.id.localeCompare(right.id))
  const edges = [...input.edges]
    .map((edge) => ({
      sourceComponentId: edge.sourceComponentId,
      targetComponentId: edge.targetComponentId,
    }))
    .sort((left, right) => {
      const source = left.sourceComponentId.localeCompare(right.sourceComponentId)
      return source !== 0 ? source : left.targetComponentId.localeCompare(right.targetComponentId)
    })
  const canonical = JSON.stringify({
    mode,
    engine: GRAPH_LAYOUT_CACHE_VERSION,
    components,
    edges,
  })
  return createHash('sha256').update(canonical).digest('hex')
}

function fallbackEdgePoints(source: GraphLayoutNode, target: GraphLayoutNode): GraphLayoutPoint[] {
  const sourceCenterY = source.y + source.height / 2
  const targetCenterY = target.y + target.height / 2
  const targetIsRight = target.x + target.width / 2 >= source.x + source.width / 2
  const start = targetIsRight
    ? { x: source.x + source.width, y: sourceCenterY }
    : { x: source.x, y: sourceCenterY }
  const end = targetIsRight
    ? { x: target.x, y: targetCenterY }
    : { x: target.x + target.width, y: targetCenterY }
  if (Math.abs(start.y - end.y) < 0.001) {
    return [start, end]
  }
  const midX = (start.x + end.x) / 2
  const points: GraphLayoutPoint[] = [start]
  const pushPoint = (point: GraphLayoutPoint) => {
    const last = points[points.length - 1]
    if (!last || last.x !== point.x || last.y !== point.y) {
      points.push(point)
    }
  }
  pushPoint({ x: midX, y: start.y })
  pushPoint({ x: midX, y: end.y })
  pushPoint(end)
  return points
}

function descendantsOf(nodes: readonly GraphLayoutNode[], componentId: string): Set<string> {
  const childrenByParent = new Map<string, string[]>()
  for (const node of nodes) {
    if (!node.parentId) {
      continue
    }
    const children = childrenByParent.get(node.parentId) ?? []
    children.push(node.componentId)
    childrenByParent.set(node.parentId, children)
  }
  const descendants = new Set<string>()
  const stack = [...(childrenByParent.get(componentId) ?? [])]
  while (stack.length > 0) {
    const current = stack.pop()
    if (!current || descendants.has(current)) {
      continue
    }
    descendants.add(current)
    stack.push(...(childrenByParent.get(current) ?? []))
  }
  return descendants
}

export function applyNodePositions(
  computation: GraphLayoutComputation,
  positions: ReadonlyMap<string, { x: number; y: number }>,
): GraphLayoutComputation {
  if (positions.size === 0) {
    return computation
  }

  const nodesById = new Map(computation.nodes.map((node) => [node.componentId, node]))
  const childrenByParent = new Map<string | null, GraphLayoutNode[]>()
  for (const node of computation.nodes) {
    const parentId = node.parentId && nodesById.has(node.parentId) ? node.parentId : null
    const children = childrenByParent.get(parentId) ?? []
    children.push(node)
    childrenByParent.set(parentId, children)
  }

  const deltas = new Map<string, GraphLayoutPoint>()
  const effectiveById = new Map<string, GraphLayoutNode>()
  const visited = new Set<string>()
  const visit = (node: GraphLayoutNode): void => {
    if (visited.has(node.componentId)) {
      return
    }
    visited.add(node.componentId)
    const parentDelta = node.parentId
      ? (deltas.get(node.parentId) ?? { x: 0, y: 0 })
      : { x: 0, y: 0 }
    const shiftedX = node.x + parentDelta.x
    const shiftedY = node.y + parentDelta.y
    const saved = positions.get(node.componentId)
    const effectiveX = saved ? saved.x : shiftedX
    const effectiveY = saved ? saved.y : shiftedY
    deltas.set(node.componentId, {
      x: effectiveX - node.x,
      y: effectiveY - node.y,
    })
    effectiveById.set(node.componentId, { ...node, x: effectiveX, y: effectiveY })
    for (const child of childrenByParent.get(node.componentId) ?? []) {
      visit(child)
    }
  }

  for (const root of childrenByParent.get(null) ?? []) {
    visit(root)
  }
  for (const node of computation.nodes) {
    visit(node)
  }

  const movedIds = new Set<string>()
  for (const [componentId, delta] of deltas) {
    if (Math.abs(delta.x) > 0.001 || Math.abs(delta.y) > 0.001) {
      movedIds.add(componentId)
    }
  }

  const nodes = computation.nodes.map((node) => effectiveById.get(node.componentId) ?? node)
  const edges = computation.edges.map((edge) => {
    if (!movedIds.has(edge.sourceComponentId) && !movedIds.has(edge.targetComponentId)) {
      return edge
    }
    const source = effectiveById.get(edge.sourceComponentId)
    const target = effectiveById.get(edge.targetComponentId)
    if (!source || !target || edge.sourceComponentId === edge.targetComponentId) {
      return edge
    }
    return { ...edge, points: fallbackEdgePoints(source, target) }
  })

  return { nodes, edges }
}

export function createGraphLayoutService(
  dependencies: GraphLayoutServiceDependencies,
): GraphLayoutService {
  const now = dependencies.now ?? (() => new Date())

  async function layout(workspaceId: string, mode: GraphLayoutMode): Promise<GraphLayoutResult> {
    const spec = await dependencies.getSpec(workspaceId)
    const input = toLayoutInput(spec, mode)
    const graphHash = layoutInputHash(input, mode)
    const hasFlow = spec.status === 'ready' && (spec.snapshot?.flows.length ?? 0) > 0

    let computed = dependencies.repository.get(graphHash)
    if (!computed) {
      computed =
        input.components.length === 0
          ? { nodes: [], edges: [] }
          : await dependencies.computeLayout(input)
      dependencies.repository.save(graphHash, mode, computed, now().toISOString())
    }

    const positions = new Map(
      dependencies.nodePositions
        .list(workspaceId, mode)
        .map((position) => [position.componentId, { x: position.x, y: position.y }]),
    )
    return { workspaceId, mode, graphHash, hasFlow, ...applyNodePositions(computed, positions) }
  }

  return {
    layout,
    setNodePosition: async ({ workspaceId, mode, componentId, x, y }) => {
      const before = await layout(workspaceId, mode)
      const previous = before.nodes.find((node) => node.componentId === componentId)
      const deltaX = previous ? x - previous.x : 0
      const deltaY = previous ? y - previous.y : 0
      const updatedAt = now().toISOString()
      if (Math.abs(deltaX) > 0.001 || Math.abs(deltaY) > 0.001) {
        const saved = new Map(
          dependencies.nodePositions
            .list(workspaceId, mode)
            .map((position) => [position.componentId, position]),
        )
        for (const descendantId of descendantsOf(before.nodes, componentId)) {
          const position = saved.get(descendantId)
          if (!position) {
            continue
          }
          dependencies.nodePositions.set(
            workspaceId,
            mode,
            descendantId,
            position.x + deltaX,
            position.y + deltaY,
            updatedAt,
          )
        }
      }
      dependencies.nodePositions.set(workspaceId, mode, componentId, x, y, updatedAt)
      return layout(workspaceId, mode)
    },
    resetNodePositions: async (workspaceId, mode) => {
      await dependencies.getSpec(workspaceId)
      dependencies.nodePositions.clear(workspaceId, mode)
      return layout(workspaceId, mode)
    },
    clearWorkspacePositions: (workspaceId) => {
      dependencies.nodePositions.clearWorkspace(workspaceId)
    },
  }
}
