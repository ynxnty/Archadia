import type { AelComponent, AelImplBinding, AelInvariant } from '@shared-contracts/domain'
import { ShieldCheck, X } from 'lucide-react'
import { type ArchNodeCardData, buildArchNodeCardData } from '@/entities/arch-node'
import { useUIEnv } from '@/shared/config'
import { CompIcon } from '@/shared/ui'

export interface NodeInspectorProps {
  component: AelComponent
  binding: AelImplBinding | undefined
  invariants: AelInvariant[]
  onClose: () => void
}

function inspectorPresentation(
  component: AelComponent,
  binding: AelImplBinding | undefined,
): ArchNodeCardData {
  return buildArchNodeCardData(component, binding)
}

export function NodeInspector({ component, binding, invariants, onClose }: NodeInspectorProps) {
  const { isDark, motionEnabled } = useUIEnv()
  const presentation = inspectorPresentation(component, binding)
  const description = component.description ?? component.statement
  const owns = binding?.owns ?? []

  return (
    <aside
      aria-label={`Component Inspector: ${presentation.label}`}
      data-testid="component-inspector"
      className={`absolute top-4 right-4 bottom-20 w-80 z-20 rounded-2xl backdrop-blur-xl border flex flex-col overflow-hidden ${
        motionEnabled ? 'transition-colors duration-300' : ''
      } ${
        isDark
          ? 'bg-[#080C12]/92 border-white/[0.07] shadow-[0_18px_48px_rgba(0,0,0,0.75)]'
          : 'bg-white/90 border-slate-200/80 shadow-[0_16px_40px_rgba(15,23,42,0.1)]'
      }`}
    >
      <div
        className={`p-4 border-b flex items-start justify-between gap-2 ${
          isDark ? 'border-white/[0.06] bg-[#0B1018]/80' : 'border-slate-200/70 bg-white/60'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className={`p-2 rounded-xl bg-gradient-to-br ${presentation.iconGradient} text-white shadow-sm`}
          >
            <CompIcon type={presentation.icon} className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <h3
              className={`text-[12px] font-bold tracking-[-0.02em] truncate ${
                isDark ? 'text-slate-100' : 'text-slate-900'
              }`}
            >
              {presentation.label}
            </h3>
            <p className="text-[10px] text-slate-400 truncate">
              {presentation.type} · {presentation.tech}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Component Inspector"
          title="Close Inspector"
          className={`p-1 rounded-lg cursor-pointer ${
            isDark
              ? 'text-slate-400 hover:text-slate-200 hover:bg-white/10'
              : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
          }`}
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        <section>
          <div className="text-[9.5px] font-semibold uppercase tracking-[0.08em] text-slate-400 mb-1.5">
            Description
          </div>
          <p
            data-testid="component-inspector-description"
            className={`text-[10.5px] leading-relaxed ${
              isDark ? 'text-slate-300' : 'text-slate-600'
            }`}
          >
            {description.length > 0 ? description : 'No description provided.'}
          </p>
        </section>

        <section>
          <div className="text-[9.5px] font-semibold uppercase tracking-[0.08em] text-slate-400 mb-1.5">
            .ael/ Boundary &amp; Invariants
          </div>
          <div
            data-testid="component-inspector-owns"
            className={`px-2.5 py-1.5 rounded-lg border text-[10.5px] mb-2 space-y-1 ${
              isDark
                ? 'bg-[#05080D] border-white/[0.06] text-indigo-300'
                : 'bg-slate-50 border-slate-200/80 text-indigo-700'
            }`}
          >
            {owns.length > 0 ? (
              owns.map((glob) => (
                <div key={glob} className="truncate font-mono" title={glob}>
                  {glob}
                </div>
              ))
            ) : (
              <div className="truncate text-slate-400">
                {component.external ? 'external' : 'no owned paths'}
              </div>
            )}
          </div>
          {invariants.length > 0 ? (
            <ul className="space-y-1.5">
              {invariants.map((invariant) => (
                <li
                  key={invariant.id}
                  data-testid={`component-inspector-invariant-${invariant.id}`}
                  className={`flex items-start gap-1.5 text-[10.5px] ${
                    isDark ? 'text-slate-300' : 'text-slate-600'
                  }`}
                >
                  <ShieldCheck className="w-3 h-3 mt-0.5 text-emerald-500 shrink-0" />
                  <span className="min-w-0">
                    <span className="block font-semibold">{invariant.title || invariant.id}</span>
                    <span className="block opacity-80">{invariant.statement}</span>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[10.5px] text-slate-400">No Invariants scoped to this Component.</p>
          )}
        </section>

        <section data-testid="component-inspector-related-prs">
          <div className="text-[9.5px] font-semibold uppercase tracking-[0.08em] text-slate-400 mb-1.5">
            Linked PRs
          </div>
          <p className="text-[10.5px] text-slate-400">
            Related Pull Requests will appear here once PR linking is connected.
          </p>
        </section>

        <section data-testid="component-inspector-related-adrs">
          <div className="text-[9.5px] font-semibold uppercase tracking-[0.08em] text-slate-400 mb-1.5">
            Linked ADRs
          </div>
          <p className="text-[10.5px] text-slate-400">
            Related ADRs will appear here once ADR linking is connected.
          </p>
        </section>
      </div>
    </aside>
  )
}
