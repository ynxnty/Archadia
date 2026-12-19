import { create } from 'zustand'

export interface CanvasViewport {
  x: number
  y: number
  zoom: number
}

export interface ArchitectureCanvasState {
  selectedComponentId: string | null
  viewport: CanvasViewport | null
  selectComponent: (componentId: string) => void
  clearSelection: () => void
  setViewport: (viewport: CanvasViewport) => void
}

export const useArchitectureCanvasStore = create<ArchitectureCanvasState>((set) => ({
  selectedComponentId: null,
  viewport: null,
  selectComponent: (componentId) => set({ selectedComponentId: componentId }),
  clearSelection: () => set({ selectedComponentId: null }),
  setViewport: (viewport) => set({ viewport }),
}))
