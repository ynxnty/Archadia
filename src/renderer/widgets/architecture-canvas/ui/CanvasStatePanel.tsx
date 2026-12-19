import { AlertTriangle, Network } from 'lucide-react'
import type { ReactNode } from 'react'
import { useUIEnv } from '@/shared/config'

export interface CanvasStatePanelProps {
  tone?: 'neutral' | 'warning' | 'error'
  eyebrow: string
  title: string
  description: string
  details?: string[]
  actions?: ReactNode
}

export function CanvasStatePanel({
  tone = 'neutral',
  eyebrow,
  title,
  description,
  details = [],
  actions,
}: CanvasStatePanelProps) {
  const { isDark } = useUIEnv()
  const isError = tone === 'error'
  const isWarning = tone === 'warning'
  const iconTone = isError
    ? isDark
      ? 'bg-rose-500/15 border-rose-400/30 text-rose-300'
      : 'bg-rose-50 border-rose-200 text-rose-600'
    : isWarning
      ? isDark
        ? 'bg-amber-500/15 border-amber-400/30 text-amber-300'
        : 'bg-amber-50 border-amber-200 text-amber-700'
      : isDark
        ? 'bg-[#2B8B84]/15 border-[#2B8B84]/30 text-[#BBE9F4]'
        : 'bg-[#BBE9F4]/35 border-[#2B8B84]/30 text-[#243D78]'

  return (
    <div
      data-testid="architecture-canvas-empty-state"
      className={`w-full max-w-lg rounded-2xl border backdrop-blur-xl px-6 py-7 text-center shadow-xl ${
        isDark
          ? 'bg-[#080C12]/92 border-white/[0.08] text-[#F0F9FC]'
          : 'bg-white/92 border-slate-200/90 text-slate-900'
      }`}
    >
      <div
        className={`mx-auto mb-4 inline-flex items-center justify-center w-11 h-11 rounded-2xl border ${iconTone}`}
      >
        {isError || isWarning ? (
          <AlertTriangle className="w-5 h-5" />
        ) : (
          <Network className="w-5 h-5" />
        )}
      </div>
      <div
        className={`text-[9.5px] font-bold uppercase tracking-[0.12em] mb-1.5 ${
          isDark ? 'text-[#8FAAB8]' : 'text-slate-500'
        }`}
      >
        {eyebrow}
      </div>
      <h2 className="text-[15px] font-bold tracking-tight">{title}</h2>
      <p
        className={`text-[11px] leading-relaxed mt-2 whitespace-pre-line ${
          isDark ? 'text-[#8FAAB8]' : 'text-slate-600'
        }`}
      >
        {description}
      </p>
      {details.length > 0 && (
        <div
          className={`mt-4 rounded-xl border px-3 py-2 text-left text-[10px] font-mono space-y-1 ${
            isDark
              ? 'bg-[#05080D] border-white/[0.06] text-[#BBE9F4]/80'
              : 'bg-slate-50 border-slate-200/80 text-slate-600'
          }`}
        >
          {details.map((detail) => (
            <div key={detail} className="truncate">
              {detail}
            </div>
          ))}
        </div>
      )}
      {actions && <div className="mt-4 flex justify-center">{actions}</div>}
    </div>
  )
}
