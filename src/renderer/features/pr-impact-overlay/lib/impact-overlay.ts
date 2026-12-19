export interface OverlayEdgeEndpoints {
  id: string
  sourceComponentId: string
  targetComponentId: string
}

/**
 * An edge is emphasized when both of its endpoint Components are Impacted Components.
 * Architecture mode: `uses` edges. Data Flow mode: consecutive Flow step segments.
 */
export function computeImpactedEdgeIds(
  edges: readonly OverlayEdgeEndpoints[],
  impactedComponentIds: ReadonlySet<string>,
): Set<string> {
  const impacted = new Set<string>()
  for (const edge of edges) {
    if (
      impactedComponentIds.has(edge.sourceComponentId) &&
      impactedComponentIds.has(edge.targetComponentId)
    ) {
      impacted.add(edge.id)
    }
  }
  return impacted
}

export interface ImpactedComponentDelta {
  additions: number
  deletions: number
}

export function buildImpactedComponentMap(
  impactedComponents: readonly {
    componentId: string
    additions: number
    deletions: number
  }[],
): Map<string, ImpactedComponentDelta> {
  return new Map(
    impactedComponents.map((component) => [
      component.componentId,
      { additions: component.additions, deletions: component.deletions },
    ]),
  )
}
