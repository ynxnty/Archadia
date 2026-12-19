import type { GraphLayoutMode } from '@shared-contracts/domain'
import { create } from 'zustand'

export interface CanvasViewport {
  x: number
  y: number
  zoom: number
}

export interface FocusComponentRequest {
  componentId: string
  nonce: number
}

export interface ArchitectureCanvasState {
  selectedComponentId: string | null
  inspectorOpen: boolean
  diagramMode: GraphLayoutMode
  viewport: CanvasViewport | null
  focusRequest: FocusComponentRequest | null
  selectComponent: (componentId: string) => void
  focusComponent: (componentId: string) => void
  clearFocusRequest: () => void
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
  focusRequest: null,
  selectComponent: (componentId) => set({ selectedComponentId: componentId, inspectorOpen: true }),
  focusComponent: (componentId) =>
    set((state) => ({
      selectedComponentId: componentId,
      inspectorOpen: true,
      focusRequest: {
        componentId,
        nonce: (state.focusRequest?.nonce ?? 0) + 1,
      },
    })),
  clearFocusRequest: () => set({ focusRequest: null }),
  clearSelection: () => set({ selectedComponentId: null }),
  closeInspector: () => set({ inspectorOpen: false }),
  setDiagramMode: (diagramMode) =>
    set({ diagramMode, selectedComponentId: null, inspectorOpen: false }),
  setViewport: (viewport) => set({ viewport }),
}))
