import { create } from 'zustand'

export interface CanvasViewport {
  x: number
  y: number
  zoom: number
}

export interface ArchitectureCanvasState {
  selectedComponentId: string | null
  inspectorOpen: boolean
  viewport: CanvasViewport | null
  selectComponent: (componentId: string) => void
  clearSelection: () => void
  closeInspector: () => void
  setViewport: (viewport: CanvasViewport) => void
}

export const useArchitectureCanvasStore = create<ArchitectureCanvasState>((set) => ({
  selectedComponentId: null,
  inspectorOpen: false,
  viewport: null,
  selectComponent: (componentId) => set({ selectedComponentId: componentId, inspectorOpen: true }),
  clearSelection: () => set({ selectedComponentId: null }),
  closeInspector: () => set({ inspectorOpen: false }),
  setViewport: (viewport) => set({ viewport }),
}))
