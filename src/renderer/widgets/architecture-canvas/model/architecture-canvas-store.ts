import type { GraphLayoutMode } from '@shared-contracts/domain'
import { create } from 'zustand'

export interface CanvasViewport {
  x: number
  y: number
  zoom: number
}

export interface ArchitectureCanvasState {
  selectedComponentId: string | null
  inspectorOpen: boolean
  diagramMode: GraphLayoutMode
  viewport: CanvasViewport | null
  selectComponent: (componentId: string) => void
  clearSelection: () => void
  closeInspector: () => void
  setDiagramMode: (mode: GraphLayoutMode) => void
  setViewport: (viewport: CanvasViewport) => void
}

export const useArchitectureCanvasStore = create<ArchitectureCanvasState>((set) => ({
  selectedComponentId: null,
  inspectorOpen: false,
  diagramMode: 'architecture',
  viewport: null,
  selectComponent: (componentId) => set({ selectedComponentId: componentId, inspectorOpen: true }),
  clearSelection: () => set({ selectedComponentId: null }),
  closeInspector: () => set({ inspectorOpen: false }),
  setDiagramMode: (diagramMode) =>
    set({ diagramMode, selectedComponentId: null, inspectorOpen: false }),
  setViewport: (viewport) => set({ viewport }),
}))
