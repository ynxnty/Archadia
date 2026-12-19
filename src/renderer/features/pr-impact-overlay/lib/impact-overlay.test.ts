import { describe, expect, it } from 'vitest'
import { buildImpactedComponentMap, computeImpactedEdgeIds } from './impact-overlay'

describe('PR impact overlay helpers', () => {
  it('emphasizes only edges whose endpoints are both impacted', () => {
    const kept = computeImpactedEdgeIds(
      [
        { id: 'a->b', sourceComponentId: 'a', targetComponentId: 'b' },
        { id: 'b->c', sourceComponentId: 'b', targetComponentId: 'c' },
        { id: 'c->a', sourceComponentId: 'c', targetComponentId: 'a' },
      ],
      new Set(['a', 'b']),
    )
    expect([...kept]).toEqual(['a->b'])
  })

  it('maps impacted component diff deltas by component id', () => {
    const map = buildImpactedComponentMap([
      { componentId: 'renderer_fsd', additions: 15, deletions: 3 },
      { componentId: 'orpc_bridge', additions: 4, deletions: 1 },
    ])
    expect(map.get('renderer_fsd')).toEqual({ additions: 15, deletions: 3 })
    expect(map.get('orpc_bridge')).toEqual({ additions: 4, deletions: 1 })
  })
})
