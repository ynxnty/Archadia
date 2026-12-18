import { Columns2, Compass } from 'lucide-react'
import { SlidingPillSwitch } from '@/shared/ui'
import type { WorkbenchMode } from '../lib/workbench-mode'

export interface WorkbenchModeSwitchProps {
  value: WorkbenchMode
  onChange: (mode: WorkbenchMode) => void
}

const OPTIONS = [
  { value: 'spatial' as const, label: 'Spatial Canvas', icon: Compass },
  { value: 'ide' as const, label: 'Split-Pane IDE', icon: Columns2 },
]

export function WorkbenchModeSwitch({ value, onChange }: WorkbenchModeSwitchProps) {
  return (
    <SlidingPillSwitch
      options={OPTIONS}
      value={value}
      onChange={onChange}
      ariaLabel="Workbench view"
      widthClass="w-[268px]"
    />
  )
}
