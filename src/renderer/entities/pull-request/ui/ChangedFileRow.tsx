import { FileCode } from 'lucide-react'
import type { ReactNode } from 'react'
import { useUIEnv } from '@/shared/config'

export interface ChangedFileRowProps {
  path: string
  adds: string
  dels: string
  statusLabel?: string
  targetNodeSlot?: ReactNode
  testId?: string
}

export function ChangedFileRow({
  path,
  adds,
  dels,
  statusLabel,
  targetNodeSlot,
  testId,
}: ChangedFileRowProps) {
  const { isDark } = useUIEnv()

  return (
    <div
      data-testid={testId}
      className={`px-3.5 py-2 flex items-center justify-between gap-3 text-[11px] tabular-nums ${
        isDark ? 'hover:bg-white/[0.03]' : 'hover:bg-slate-50/80'
      }`}
    >
      <div className="flex items-center gap-2 min-w-0">
        <FileCode className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        <span title={path} className={`truncate ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
          {path}
        </span>
        {statusLabel && <span className="text-[9.5px] text-slate-400 shrink-0">{statusLabel}</span>}
      </div>
      <div className="flex items-center gap-2.5 shrink-0">
        <span className="text-emerald-500 font-semibold">{adds}</span>
        <span className="text-rose-400 font-semibold">{dels}</span>
        {targetNodeSlot}
      </div>
    </div>
  )
}
