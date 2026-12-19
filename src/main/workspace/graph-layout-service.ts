import { createHash } from 'node:crypto'
import {
  type AelSpecView,
  GRAPH_LAYOUT_ENGINE,
  type GraphLayoutComputation,
  type GraphLayoutComputationInput,
  type GraphLayoutMode,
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

export function applyNodePositions(
  computation: GraphLayoutComputation,
  positions: ReadonlyMap<string, { x: number; y: number }>,
): GraphLayoutComputation {
  if (positions.size === 0) {
    return computation
  }
  return {
    nodes: computation.nodes.map((node) => {
      const position = positions.get(node.componentId)
      return position ? { ...node, x: position.x, y: position.y } : node
    }),
    edges: computation.edges,
  }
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
      await dependencies.getSpec(workspaceId)
      dependencies.nodePositions.set(workspaceId, mode, componentId, x, y, now().toISOString())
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
