import { beforeEach, describe, expect, it } from 'vitest'
import { useArchitectureCanvasStore } from './architecture-canvas-store'

beforeEach(() => {
  useArchitectureCanvasStore.setState({
    selectedComponentId: null,
    viewport: null,
  })
})

describe('architecture canvas store', () => {
  it('tracks the selected component and clears it', () => {
    useArchitectureCanvasStore.getState().selectComponent('renderer_fsd')
    expect(useArchitectureCanvasStore.getState().selectedComponentId).toBe('renderer_fsd')

    useArchitectureCanvasStore.getState().clearSelection()
    expect(useArchitectureCanvasStore.getState().selectedComponentId).toBeNull()
  })

  it('stores the viewport', () => {
    useArchitectureCanvasStore.getState().setViewport({ x: 10, y: 20, zoom: 0.8 })
    expect(useArchitectureCanvasStore.getState().viewport).toEqual({ x: 10, y: 20, zoom: 0.8 })
  })
})
