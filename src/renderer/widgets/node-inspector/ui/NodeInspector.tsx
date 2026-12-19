import type {
  AelComponent,
  AelImplBinding,
  AelInvariant,
  PullRequestImpactResult,
} from '@shared-contracts/domain'
import { FileText, ShieldCheck, X } from 'lucide-react'
import { type ArchNodeCardData, buildArchNodeCardData } from '@/entities/arch-node'
import { UnmappedFilesGroup } from '@/entities/pull-request'
import { useUIEnv } from '@/shared/config'
import { CompIcon } from '@/shared/ui'

export interface InspectorLinkedPullRequest {
  number: number
  title: string
}

export interface InspectorActivePullRequest {
  number: number
  impact: PullRequestImpactResult
}

export interface InspectorLinkedAdr {
  id: string
  title: string
  status: string | null
}

export interface NodeInspectorProps {
  component: AelComponent
  binding: AelImplBinding | undefined
  invariants: AelInvariant[]
  activePullRequest?: InspectorActivePullRequest | null | undefined
  linkedPullRequests?: readonly InspectorLinkedPullRequest[] | undefined
  linkedPullRequestsLoading?: boolean | undefined
  linkedPullRequestsError?: boolean | undefined
  onSelectPullRequest?: ((number: number) => void) | undefined
  linkedAdrs?: readonly InspectorLinkedAdr[] | undefined
  linkedAdrsLoading?: boolean | undefined
  linkedAdrsError?: boolean | undefined
  onOpenAdr?: ((adrId: string) => void) | undefined
  onOpenInIde?: ((componentId: string) => void) | undefined
  onClose: () => void
}

function inspectorPresentation(
  component: AelComponent,
  binding: AelImplBinding | undefined,
): ArchNodeCardData {
  return buildArchNodeCardData(component, binding)
}

export function NodeInspector({
  component,
  binding,
  invariants,
  activePullRequest = null,
  linkedPullRequests = [],
  linkedPullRequestsLoading = false,
  linkedPullRequestsError = false,
  onSelectPullRequest,
  linkedAdrs = [],
  linkedAdrsLoading = false,
  linkedAdrsError = false,
  onOpenAdr,
  onOpenInIde,
  onClose,
}: NodeInspectorProps) {
  const { isDark, motionEnabled } = useUIEnv()
  const presentation = inspectorPresentation(component, binding)
  const description = component.description ?? component.statement
  const owns = binding?.owns ?? []
  const activeImpact = activePullRequest
    ? activePullRequest.impact.impactedComponents.find(
        (impacted) => impacted.componentId === component.id,
      )
    : undefined
  const activeUnmappedFiles = activePullRequest?.impact.unmappedFiles ?? []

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

        {activePullRequest && activeImpact && (
          <section data-testid="component-inspector-active-pr">
            <div className="text-[9.5px] font-semibold uppercase tracking-[0.08em] text-amber-500 mb-1.5">
              PR #{activePullRequest.number} Touched Files
            </div>
            <div className="space-y-1">
              {activeImpact.files.map((file) => (
                <div
                  key={`${file.filename}:${file.previousFilename ?? ''}`}
                  data-testid={`component-inspector-pr-file-${file.filename}`}
                  className={`px-2.5 py-1.5 rounded-lg border flex items-center justify-between gap-2 text-[10px] tabular-nums ${
                    isDark
                      ? 'bg-amber-500/[0.08] border-amber-500/[0.16] text-slate-200'
                      : 'bg-amber-50/80 border-amber-200/80 text-slate-800'
                  }`}
                >
                  <span className="truncate" title={file.filename}>
                    {file.filename}
                  </span>
                  <span
                    className={`shrink-0 font-semibold ${
                      isDark ? 'text-amber-300' : 'text-amber-800'
                    }`}
                  >
                    +{file.additions} -{file.deletions}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {activePullRequest && activeUnmappedFiles.length > 0 && (
          <section data-testid="component-inspector-unmapped">
            <UnmappedFilesGroup files={activeUnmappedFiles} variant="inspector" />
          </section>
        )}

        <section data-testid="component-inspector-related-prs">
          <div className="text-[9.5px] font-semibold uppercase tracking-[0.08em] text-slate-400 mb-1.5">
            Linked PRs
          </div>
          {linkedPullRequestsLoading && (
            <p className="text-[10.5px] text-slate-400">Loading linked pull requests…</p>
          )}
          {linkedPullRequestsError && (
            <p role="status" className="text-[10.5px] text-amber-500">
              Could not load linked pull requests.
            </p>
          )}
          {!linkedPullRequestsLoading &&
            !linkedPullRequestsError &&
            linkedPullRequests.length === 0 && (
              <p className="text-[10.5px] text-slate-400">
                No Pull Requests impact this Component.
              </p>
            )}
          {linkedPullRequests.length > 0 && (
            <div className="space-y-1.5">
              {linkedPullRequests.map((pullRequest) => (
                <button
                  key={pullRequest.number}
                  type="button"
                  data-testid={`component-inspector-linked-pr-${pullRequest.number}`}
                  onClick={() => onSelectPullRequest?.(pullRequest.number)}
                  className={`w-full text-left p-2 rounded-xl border cursor-pointer ${
                    motionEnabled ? 'transition-colors' : ''
                  } ${
                    isDark
                      ? 'bg-amber-500/[0.08] hover:bg-amber-500/14 border-amber-500/[0.16]'
                      : 'bg-amber-50/60 hover:bg-amber-50 border-amber-200/80'
                  }`}
                >
                  <div className="flex items-center justify-between text-[10.5px] tabular-nums">
                    <span className={`font-bold ${isDark ? 'text-amber-300' : 'text-amber-800'}`}>
                      PR #{pullRequest.number}
                    </span>
                  </div>
                  <div
                    className={`text-[11px] truncate ${
                      isDark ? 'text-slate-200' : 'text-slate-800'
                    }`}
                  >
                    {pullRequest.title}
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>

        <section data-testid="component-inspector-related-adrs">
          <div className="text-[9.5px] font-semibold uppercase tracking-[0.08em] text-slate-400 mb-1.5">
            Linked ADRs
          </div>
          {linkedAdrsLoading && (
            <p className="text-[10.5px] text-slate-400">Loading linked ADRs…</p>
          )}
          {linkedAdrsError && (
            <p role="status" className="text-[10.5px] text-amber-500">
              Could not load linked ADRs.
            </p>
          )}
          {!linkedAdrsLoading && !linkedAdrsError && linkedAdrs.length === 0 && (
            <p className="text-[10.5px] text-slate-400">No ADRs link this Component.</p>
          )}
          {linkedAdrs.length > 0 && (
            <div className="space-y-1.5">
              {linkedAdrs.map((adr) => (
                <button
                  key={adr.id}
                  type="button"
                  data-testid={`component-inspector-linked-adr-${adr.id}`}
                  onClick={() => onOpenAdr?.(adr.id)}
                  className={`w-full text-left p-2.5 rounded-xl border cursor-pointer ${
                    motionEnabled ? 'transition-colors' : ''
                  } ${
                    isDark
                      ? 'bg-white/[0.025] hover:bg-indigo-500/12 border-white/[0.06] hover:border-indigo-400/35'
                      : 'bg-white/80 hover:bg-indigo-50/70 border-slate-200/80 hover:border-indigo-300'
                  }`}
                >
                  <div className="flex items-center gap-1.5 mb-0.5">
                    <FileText
                      className={`w-3 h-3 shrink-0 ${isDark ? 'text-indigo-400' : 'text-indigo-600'}`}
                    />
                    <span
                      className={`text-[10.5px] font-bold ${
                        isDark ? 'text-indigo-400' : 'text-indigo-600'
                      }`}
                    >
                      {adr.id}
                    </span>
                    {adr.status && (
                      <span className="text-[9.5px] text-slate-400">{adr.status}</span>
                    )}
                  </div>
                  <div
                    className={`text-[11px] truncate ${
                      isDark ? 'text-slate-200' : 'text-slate-800'
                    }`}
                    title={adr.title}
                  >
                    {adr.title}
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>
      {onOpenInIde && (
        <div
          className={`p-3 border-t ${
            isDark ? 'border-white/[0.06] bg-[#0B1018]/80' : 'border-slate-200/70 bg-white/60'
          }`}
        >
          <button
            type="button"
            data-testid="component-inspector-open-in-ide"
            onClick={() => onOpenInIde(component.id)}
            className="w-full py-2 rounded-xl bg-gradient-to-r from-[#2B8B84] to-[#243D78] border border-white/[0.12] text-[#E8F6FA] text-[11px] font-semibold shadow-sm hover:brightness-110 cursor-pointer active:scale-[0.98] transition-all"
          >
            Open in Split-Pane IDE -&gt;
          </button>
        </div>
      )}
    </aside>
  )
}
