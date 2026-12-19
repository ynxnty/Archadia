import { create } from 'zustand'

export interface PrImpactOverlayState {
  overlayPrNumber: number | null
  setOverlayPrNumber: (prNumber: number | null) => void
  clearOverlay: () => void
}

export const usePrImpactOverlayStore = create<PrImpactOverlayState>((set) => ({
  overlayPrNumber: null,
  setOverlayPrNumber: (overlayPrNumber) => set({ overlayPrNumber }),
  clearOverlay: () => set({ overlayPrNumber: null }),
}))
