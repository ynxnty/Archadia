import type { AdrDetail } from '@shared-contracts/domain'
import { AlertTriangle, CheckCircle2, Network } from 'lucide-react'
import { useUIEnv } from '@/shared/config'
import { StatusPill } from '@/shared/ui'
import { AdrDiagrams } from './AdrDiagramView'

export interface AdrDecisionCardsProps {
  adr: AdrDetail
}

export function AdrDecisionCards({ adr }: AdrDecisionCardsProps) {
  const { isDark } = useUIEnv()

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <span
          className={`px-2 py-0.5 rounded-md border text-[10.5px] font-bold ${
            isDark
              ? 'bg-indigo-500/15 border-indigo-400/30 text-indigo-300'
              : 'bg-indigo-50 border-indigo-200 text-indigo-700'
          }`}
        >
          {adr.id}
        </span>
        {adr.status && <StatusPill status={adr.status} />}
        <span className="text-[10.5px] text-slate-400 tabular-nums">
          {adr.date ?? 'No date'} · {adr.filePath}
        </span>
      </div>

      <h2
        className={`text-[15px] font-bold tracking-[-0.02em] ${
          isDark ? 'text-slate-100' : 'text-slate-900'
        }`}
      >
        {adr.title}
      </h2>

      {adr.components.length > 0 && (
        <div
          className={`p-3.5 rounded-xl border space-y-2 ${
            isDark ? 'bg-[#090D14] border-white/[0.07]' : 'bg-white border-slate-200/90'
          }`}
        >
          <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400">
            Component Links
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {adr.components.map((componentId) => {
              const unknown = adr.componentWarnings.some(
                (warning) => warning.componentId === componentId,
              )
              return (
                <span
                  key={componentId}
                  title={unknown ? 'This component id does not exist in the AEL Spec' : undefined}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10.5px] font-medium ${
                    unknown
                      ? isDark
                        ? 'bg-amber-500/15 border-amber-500/35 text-amber-300'
                        : 'bg-amber-50 border-amber-200 text-amber-900'
                      : isDark
                        ? 'bg-[#161E31] border-white/10 text-slate-300'
                        : 'bg-slate-100 border-slate-200 text-slate-700'
                  }`}
                >
                  {unknown ? (
                    <AlertTriangle className="w-3 h-3" />
                  ) : (
                    <Network className="w-3 h-3" />
                  )}
                  {componentId}
                </span>
              )
            })}
          </div>
          {adr.componentWarnings.length > 0 && (
            <div
              role="status"
              className={`rounded-lg border px-3 py-2 text-[10.5px] leading-relaxed ${
                isDark
                  ? 'bg-amber-500/10 border-amber-400/30 text-amber-200'
                  : 'bg-amber-50 border-amber-200 text-amber-900'
              }`}
            >
              {adr.componentWarnings.map((warning) => warning.message).join('; ')}
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        <div
          className={`p-3.5 rounded-xl border ${
            isDark ? 'bg-[#0A0F17] border-white/[0.06]' : 'bg-white border-slate-200'
          }`}
        >
          <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400 mb-1">
            Context
          </div>
          <p
            className={`text-[11.5px] leading-relaxed whitespace-pre-line ${
              isDark ? 'text-[#D6EEF5]' : 'text-slate-700'
            }`}
          >
            {adr.context}
          </p>
        </div>

        <div
          className={`p-3.5 rounded-xl border ${
            isDark ? 'bg-[#2B8B84]/12 border-[#2B8B84]/35' : 'bg-[#BBE9F4]/25 border-[#2B8B84]/30'
          }`}
        >
          <div
            className={`text-[10px] font-semibold uppercase tracking-[0.08em] mb-1 ${
              isDark ? 'text-[#BBE9F4]' : 'text-[#243D78]'
            }`}
          >
            Decision
          </div>
          <p
            className={`text-[11.5px] leading-relaxed whitespace-pre-line ${
              isDark ? 'text-[#F0F9FC]' : 'text-slate-800'
            }`}
          >
            {adr.decision}
          </p>
        </div>
      </div>

      <AdrDiagrams diagrams={adr.diagrams} />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        <div
          className={`p-3.5 rounded-xl border ${
            isDark
              ? 'bg-emerald-500/10 border-emerald-500/25'
              : 'bg-emerald-50/80 border-emerald-200'
          }`}
        >
          <div
            className={`text-[10px] font-semibold uppercase tracking-[0.08em] mb-1.5 ${
              isDark ? 'text-emerald-300' : 'text-emerald-700'
            }`}
          >
            Positive Outcomes
          </div>
          <ul className={`space-y-1.5 text-[11px] ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
            {adr.consequences.positive.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
            {adr.consequences.positive.length === 0 && (
              <li className="text-slate-400">No positive outcomes recorded.</li>
            )}
          </ul>
        </div>
        <div
          className={`p-3.5 rounded-xl border ${
            isDark ? 'bg-amber-500/10 border-amber-500/25' : 'bg-amber-50/80 border-amber-200'
          }`}
        >
          <div
            className={`text-[10px] font-semibold uppercase tracking-[0.08em] mb-1.5 ${
              isDark ? 'text-amber-300' : 'text-amber-800'
            }`}
          >
            Trade-offs &amp; Mitigations
          </div>
          <ul className={`space-y-1.5 text-[11px] ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
            {adr.consequences.tradeoffs.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
            {adr.consequences.tradeoffs.length === 0 && (
              <li className="text-slate-400">No trade-offs recorded.</li>
            )}
          </ul>
        </div>
      </div>
    </div>
  )
}
