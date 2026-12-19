import type { AelSpecView, GraphLayoutComputation } from '@shared-contracts/domain'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createInMemoryDatabase } from '../db/database'
import { createGraphLayoutCacheRepository } from '../db/repositories/graph-layout-cache'
import { createNodePositionRepository } from '../db/repositories/node-positions'
import { createWorkspaceRepository } from '../db/repositories/workspaces'
import { createGraphLayoutService, layoutInputHash, toLayoutInput } from './graph-layout-service'

const openDatabases: Array<{ close: () => void }> = []

afterEach(() => {
  for (const database of openDatabases.splice(0)) {
    database.close()
  }
})

function specView(ids: string[], reverse = false): AelSpecView {
  const components = ids.map((id) => ({
    id,
    title: id,
    statement: '',
    description: null,
    parent: null,
    external: false,
    runtime: null,
    visibility: null,
    forbids: [],
  }))
  return {
    workspaceId: 'workspace-1',
    status: 'ready',
    aelVersion: '0.3.0',
    supportedVersion: '0.3.0',
    errorCode: null,
    errorMessage: null,
    loadedAt: '2026-12-18T00:00:00.000Z',
    snapshot: {
      components: reverse ? [...components].reverse() : components,
      bindings: [],
      uses:
        ids.length > 1
          ? [
              {
                sourceComponentId: ids[0] as string,
                targetComponentId: ids[1] as string,
                purpose: null,
                via: [],
              },
            ]
          : [],
      invariants: [],
      flows: [],
    },
  }
}

function fakeComputation(input: Parameters<typeof layoutInputHash>[0]): GraphLayoutComputation {
  return {
    nodes: input.components.map((component, index) => ({
      componentId: component.id,
      x: index * 300,
      y: 0,
      width: 250,
      height: 124,
      parentId: component.parent,
    })),
    edges: input.edges.map((edge, index) => ({
      id: `${edge.sourceComponentId}->${edge.targetComponentId}`,
      sourceComponentId: edge.sourceComponentId,
      targetComponentId: edge.targetComponentId,
      points: [
        { x: index, y: 0 },
        { x: index + 1, y: 0 },
      ],
    })),
  }
}

function setup() {
  const database = createInMemoryDatabase()
  openDatabases.push(database)
  createWorkspaceRepository(database.db).create({
    id: 'workspace-1',
    localPath: '/tmp/archadia-layout',
    name: 'archadia',
    owner: null,
    issueIntegrationEnabled: false,
    createdAt: '2026-12-18T00:00:00.000Z',
    lastOpenedAt: '2026-12-18T00:00:00.000Z',
  })
  const repository = createGraphLayoutCacheRepository(database.db)
  const nodePositions = createNodePositionRepository(database.db)
  const computeLayout = vi.fn(async (input: Parameters<typeof layoutInputHash>[0]) =>
    fakeComputation(input),
  )
  let spec = specView(['renderer_fsd', 'orpc_bridge'])
  const service = createGraphLayoutService({
    repository,
    nodePositions,
    getSpec: async () => spec,
    computeLayout,
    now: () => new Date('2026-12-18T12:00:00.000Z'),
  })
  return {
    database,
    repository,
    nodePositions,
    computeLayout,
    service,
    setSpec: (next: AelSpecView) => {
      spec = next
    },
  }
}

describe('graph layout service and cache', () => {
  it('computes once for the same spec and reuses the persisted hash cache', async () => {
    const { service, computeLayout, database } = setup()

    const first = await service.layout('workspace-1', 'architecture')
    expect(computeLayout).toHaveBeenCalledTimes(1)
    expect(first.nodes).toHaveLength(2)
    expect(first.edges).toHaveLength(1)
    expect(first.graphHash).toMatch(/^[a-f0-9]{64}$/)

    const second = await service.layout('workspace-1', 'architecture')
    expect(computeLayout).toHaveBeenCalledTimes(1)
    expect(second).toEqual(first)

    const reloaded = createGraphLayoutService({
      repository: createGraphLayoutCacheRepository(database.db),
      nodePositions: createNodePositionRepository(database.db),
      getSpec: async () => specView(['renderer_fsd', 'orpc_bridge']),
      computeLayout,
    })
    await expect(reloaded.layout('workspace-1', 'architecture')).resolves.toEqual(first)
    expect(computeLayout).toHaveBeenCalledTimes(1)
  })

  it('recomputes when the spec input changes', async () => {
    const { service, computeLayout, setSpec } = setup()

    const first = await service.layout('workspace-1', 'architecture')
    setSpec(specView(['renderer_fsd', 'orpc_bridge', 'main_process']))
    const second = await service.layout('workspace-1', 'architecture')

    expect(computeLayout).toHaveBeenCalledTimes(2)
    expect(second.graphHash).not.toBe(first.graphHash)
    expect(second.nodes).toHaveLength(3)
  })

  it('hashes sorted inputs and ignores ordering differences', () => {
    const forward = toLayoutInput(specView(['renderer_fsd', 'orpc_bridge']))
    const reversed = toLayoutInput(specView(['renderer_fsd', 'orpc_bridge'], true))
    expect(layoutInputHash(forward, 'architecture')).toBe(layoutInputHash(reversed, 'architecture'))
  })

  it('returns an empty layout for a workspace without a ready spec without calling the worker', async () => {
    const { service, computeLayout, setSpec } = setup()
    setSpec({
      ...specView([]),
      status: 'no-spec',
      snapshot: null,
    })

    await expect(service.layout('workspace-1', 'architecture')).resolves.toMatchObject({
      workspaceId: 'workspace-1',
      mode: 'architecture',
      nodes: [],
      edges: [],
    })
    expect(computeLayout).not.toHaveBeenCalled()
  })

  it('overlays saved drag positions on the layout and clears them on reset', async () => {
    const { service, nodePositions } = setup()
    const initial = await service.layout('workspace-1', 'architecture')
    const initialBridge = initial.nodes.find((node) => node.componentId === 'orpc_bridge')

    const saved = await service.setNodePosition({
      workspaceId: 'workspace-1',
      mode: 'architecture',
      componentId: 'orpc_bridge',
      x: 777,
      y: 333,
    })
    expect(saved.nodes.find((node) => node.componentId === 'orpc_bridge')).toMatchObject({
      x: 777,
      y: 333,
    })
    expect(saved.nodes.find((node) => node.componentId === 'renderer_fsd')).toMatchObject(
      initial.nodes.find((node) => node.componentId === 'renderer_fsd') ?? {},
    )

    const reloaded = await service.layout('workspace-1', 'architecture')
    expect(reloaded.nodes.find((node) => node.componentId === 'orpc_bridge')).toMatchObject({
      x: 777,
      y: 333,
    })

    await service.resetNodePositions('workspace-1', 'architecture')
    expect(nodePositions.list('workspace-1', 'architecture')).toEqual([])
    const reset = await service.layout('workspace-1', 'architecture')
    expect(reset.nodes.find((node) => node.componentId === 'orpc_bridge')).toMatchObject({
      x: initialBridge?.x ?? 0,
      y: initialBridge?.y ?? 0,
    })
  })

  it('keeps positions for remaining ids and ignores removed ids when the spec changes', async () => {
    const { service, nodePositions, setSpec } = setup()
    await service.setNodePosition({
      workspaceId: 'workspace-1',
      mode: 'architecture',
      componentId: 'renderer_fsd',
      x: 500,
      y: 400,
    })

    setSpec(specView(['orpc_bridge']))
    const changed = await service.layout('workspace-1', 'architecture')
    expect(changed.nodes.map((node) => node.componentId)).toEqual(['orpc_bridge'])
    expect(nodePositions.list('workspace-1', 'architecture')).toContainEqual({
      componentId: 'renderer_fsd',
      x: 500,
      y: 400,
    })

    setSpec(specView(['renderer_fsd', 'orpc_bridge']))
    const restored = await service.layout('workspace-1', 'architecture')
    expect(restored.nodes.find((node) => node.componentId === 'renderer_fsd')).toMatchObject({
      x: 500,
      y: 400,
    })
  })
})
