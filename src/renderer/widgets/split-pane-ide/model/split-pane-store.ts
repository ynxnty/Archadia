import { create } from 'zustand'

import type { IdeEntitySelection } from '@/widgets/ide-explorer'

export type { IdeEntitySelection, IdeEntityType } from '@/widgets/ide-explorer'

export const SPLIT_PRESETS = [
  { label: '30/70', percent: 30 },
  { label: '50/50', percent: 50 },
  { label: '70/30', percent: 70 },
] as const

export interface SplitPaneState {
  selectedEntity: IdeEntitySelection | null
  graphOpen: boolean
  splitPercent: number
  selectEntity: (entity: IdeEntitySelection) => void
  selectComponent: (componentId: string) => void
  selectPullRequest: (pullRequestNumber: number) => void
  selectAdr: (adrId: string) => void
  selectIssue: (issueNumber: number) => void
  clearSelection: () => void
  setGraphOpen: (open: boolean) => void
  setSplitPercent: (percent: number) => void
  applyPreset: (label: '0/100' | (typeof SPLIT_PRESETS)[number]['label']) => void
}

export const useSplitPaneStore = create<SplitPaneState>((set) => ({
  selectedEntity: null,
  graphOpen: true,
  splitPercent: 50,
  selectEntity: (selectedEntity) => set({ selectedEntity }),
  selectComponent: (componentId) => set({ selectedEntity: { type: 'component', id: componentId } }),
  selectPullRequest: (pullRequestNumber) =>
    set({ selectedEntity: { type: 'pr', id: String(pullRequestNumber) } }),
  selectAdr: (adrId) => set({ selectedEntity: { type: 'adr', id: adrId } }),
  selectIssue: (issueNumber) => set({ selectedEntity: { type: 'issue', id: String(issueNumber) } }),
  clearSelection: () => set({ selectedEntity: null }),
  setGraphOpen: (graphOpen) => set({ graphOpen }),
  setSplitPercent: (splitPercent) =>
    set({ splitPercent: Math.min(80, Math.max(20, Math.round(splitPercent))) }),
  applyPreset: (label) => {
    if (label === '0/100') {
      set({ graphOpen: false })
      return
    }
    const preset = SPLIT_PRESETS.find((entry) => entry.label === label)
    if (preset) {
      set({ graphOpen: true, splitPercent: preset.percent })
    }
  },
}))
