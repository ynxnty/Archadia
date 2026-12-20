// @vitest-environment jsdom
import type { GraphLayoutComputation } from '@shared-contracts/domain'
import { describe, expect, it } from 'vitest'
import { buildFlowNodes } from './ArchitectureCanvas'

const layout: GraphLayoutComputation = {
  nodes: [
    { componentId: 'main_process', x: 300, y: 80, width: 552, height: 188, parentId: null },
    {
      componentId: 'child_a',
      x: 316,
      y: 128,
      width: 250,
      height: 124,
      parentId: 'main_process',
    },
    {
      componentId: 'child_b',
      x: 586,
      y: 128,
      width: 250,
      height: 124,
      parentId: 'main_process',
    },
  ],
  edges: [],
}

describe('buildFlowNodes', () => {
  it('renders parent components as group nodes and nests children with relative positions', () => {
    const nodes = buildFlowNodes(layout, new Map(), null, new Map(), false)
    const byId = new Map(nodes.map((node) => [node.id, node]))

    expect(byId.get('main_process')).toMatchObject({
      type: 'architecture-group',
      position: { x: 300, y: 80 },
      style: { width: 552, height: 188, pointerEvents: 'none' },
    })
    expect(byId.get('main_process')?.parentId).toBeUndefined()

    expect(byId.get('child_a')).toMatchObject({
      type: 'architecture',
      parentId: 'main_process',
      position: { x: 16, y: 48 },
      style: { width: 250, height: 124 },
    })
    expect(byId.get('child_a')?.style).not.toHaveProperty('pointerEvents')
    expect(byId.get('child_b')).toMatchObject({
      type: 'architecture',
      parentId: 'main_process',
      position: { x: 286, y: 48 },
    })
  })
})
