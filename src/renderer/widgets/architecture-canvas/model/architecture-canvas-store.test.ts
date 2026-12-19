import { beforeEach, describe, expect, it } from 'vitest'
import { useArchitectureCanvasStore } from './architecture-canvas-store'

beforeEach(() => {
  useArchitectureCanvasStore.setState({
    selectedComponentId: null,
    inspectorOpen: false,
    diagramMode: 'architecture',
    viewport: null,
    focusRequest: null,
  })
})

describe('architecture canvas store', () => {
  it('tracks the selected component, opens the inspector, and clears it', () => {
    useArchitectureCanvasStore.getState().selectComponent('renderer_fsd')
    expect(useArchitectureCanvasStore.getState().selectedComponentId).toBe('renderer_fsd')
    expect(useArchitectureCanvasStore.getState().inspectorOpen).toBe(true)

    useArchitectureCanvasStore.getState().closeInspector()
    expect(useArchitectureCanvasStore.getState().inspectorOpen).toBe(false)
    expect(useArchitectureCanvasStore.getState().selectedComponentId).toBe('renderer_fsd')

    useArchitectureCanvasStore.getState().selectComponent('renderer_fsd')
    expect(useArchitectureCanvasStore.getState().inspectorOpen).toBe(true)

    useArchitectureCanvasStore.getState().clearSelection()
    expect(useArchitectureCanvasStore.getState().selectedComponentId).toBeNull()
  })

  it('switches the diagram mode and closes the inspector', () => {
    useArchitectureCanvasStore.getState().selectComponent('renderer_fsd')
    useArchitectureCanvasStore.getState().setDiagramMode('dataflow')
    expect(useArchitectureCanvasStore.getState().diagramMode).toBe('dataflow')
    expect(useArchitectureCanvasStore.getState().selectedComponentId).toBeNull()
    expect(useArchitectureCanvasStore.getState().inspectorOpen).toBe(false)

    useArchitectureCanvasStore.getState().setDiagramMode('architecture')
    expect(useArchitectureCanvasStore.getState().diagramMode).toBe('architecture')
  })

  it('stores the viewport', () => {
    useArchitectureCanvasStore.getState().setViewport({ x: 10, y: 20, zoom: 0.8 })
    expect(useArchitectureCanvasStore.getState().viewport).toEqual({ x: 10, y: 20, zoom: 0.8 })
  })

  it('selects and requests focus for a component from ADR navigation', () => {
    useArchitectureCanvasStore.getState().focusComponent('renderer_fsd')
    expect(useArchitectureCanvasStore.getState().selectedComponentId).toBe('renderer_fsd')
    expect(useArchitectureCanvasStore.getState().inspectorOpen).toBe(true)
    expect(useArchitectureCanvasStore.getState().focusRequest).toEqual({
      componentId: 'renderer_fsd',
      nonce: 1,
    })

    useArchitectureCanvasStore.getState().focusComponent('orpc_bridge')
    expect(useArchitectureCanvasStore.getState().focusRequest).toEqual({
      componentId: 'orpc_bridge',
      nonce: 2,
    })

    useArchitectureCanvasStore.getState().clearFocusRequest()
    expect(useArchitectureCanvasStore.getState().focusRequest).toBeNull()
    expect(useArchitectureCanvasStore.getState().selectedComponentId).toBe('orpc_bridge')
  })
})
