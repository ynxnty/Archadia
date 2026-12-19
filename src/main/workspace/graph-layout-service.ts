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

export const GRAPH_LAYOUT_CACHE_VERSION = GRAPH_LAYOUT_ENGINE

export interface GraphLayoutService {
  layout: (workspaceId: string, mode: GraphLayoutMode) => Promise<GraphLayoutResult>
}

export interface GraphLayoutServiceDependencies {
  repository: GraphLayoutCacheRepository
  getSpec: (workspaceId: string) => Promise<AelSpecView>
  computeLayout: (input: GraphLayoutComputationInput) => Promise<GraphLayoutComputation>
  now?: () => Date
}

export function toLayoutInput(spec: AelSpecView): GraphLayoutComputationInput {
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

export function createGraphLayoutService(
  dependencies: GraphLayoutServiceDependencies,
): GraphLayoutService {
  const now = dependencies.now ?? (() => new Date())

  return {
    layout: async (workspaceId, mode) => {
      const spec = await dependencies.getSpec(workspaceId)
      const input = toLayoutInput(spec)
      const graphHash = layoutInputHash(input, mode)

      const cached = dependencies.repository.get(graphHash)
      if (cached) {
        return { workspaceId, mode, graphHash, ...cached }
      }

      const computed =
        input.components.length === 0
          ? { nodes: [], edges: [] }
          : await dependencies.computeLayout(input)
      dependencies.repository.save(graphHash, mode, computed, now().toISOString())
      return { workspaceId, mode, graphHash, ...computed }
    },
  }
}
