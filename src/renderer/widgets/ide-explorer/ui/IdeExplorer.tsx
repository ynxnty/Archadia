import { useQuery } from '@tanstack/react-query'
import {
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  CircleDot,
  FileText,
  GitPullRequest,
} from 'lucide-react'
import { useState } from 'react'
import { buildArchNodeCardData } from '@/entities/arch-node'
import { usePrImpactOverlayStore } from '@/features/pr-impact-overlay'
import { orpc } from '@/shared/api'
import { useUIEnv } from '@/shared/config'
import { CompIcon } from '@/shared/ui'

export type IdeEntityType = 'component' | 'pr' | 'adr' | 'issue'

export interface IdeEntitySelection {
  type: IdeEntityType
  id: string
}

export interface IdeExplorerProps {
  workspaceId: string
  branch: string | null
  selectedEntity: IdeEntitySelection | null
  onSelectEntity: (entity: IdeEntitySelection) => void
}

interface TreeGroupState {
  components: boolean
  prs: boolean
  adrs: boolean
  issues: boolean
}

export function IdeExplorer({
  workspaceId,
  branch,
  selectedEntity,
  onSelectEntity,
}: IdeExplorerProps) {
  const { isDark, motionEnabled } = useUIEnv()
  const [openGroups, setOpenGroups] = useState<TreeGroupState>({
    components: true,
    prs: true,
    adrs: true,
    issues: true,
  })
  const specQuery = useQuery(orpc.ael.spec.queryOptions({ input: { id: workspaceId } }))
  const adrListQuery = useQuery(orpc.adr.list.queryOptions({ input: { id: workspaceId } }))
  const githubQuery = useQuery(orpc.github.list.queryOptions({ input: { id: workspaceId } }))
  const overlayPrNumber = usePrImpactOverlayStore((state) => state.overlayPrNumber)
  const setOverlayPrNumber = usePrImpactOverlayStore((state) => state.setOverlayPrNumber)
  const overlayImpactQuery = useQuery({
    ...orpc.impact.pullRequest.queryOptions({
      input: { id: workspaceId, number: overlayPrNumber ?? 0 },
    }),
    enabled: overlayPrNumber !== null,
  })

  const snapshot = specQuery.data?.status === 'ready' ? specQuery.data.snapshot : null
  const components = snapshot?.components ?? []
  const bindings = snapshot?.bindings ?? []
  const bindingByComponentId = new Map(bindings.map((binding) => [binding.componentId, binding]))
  const pullRequests = githubQuery.data?.pullRequests ?? []
  const issues = githubQuery.data?.issues ?? []
  const adrs = adrListQuery.data?.adrs ?? []
  const adrDirectory = adrListQuery.data?.directory
  const impactedComponentIds = new Set(
    (overlayImpactQuery.data?.impactedComponents ?? []).map((entry) => entry.componentId),
  )

  const toggleGroup = (group: keyof TreeGroupState) => {
    setOpenGroups((current) => ({ ...current, [group]: !current[group] }))
  }

  const groupButtonClass =
    'w-full flex items-center justify-between px-1.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400 hover:text-indigo-500 cursor-pointer'
  const itemBaseClass = `w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg text-left border border-transparent cursor-pointer ${
    motionEnabled ? 'transition-colors' : ''
  }`

  return (
    <aside
      aria-label="Workspace Explorer"
      data-testid="workspace-explorer"
      className={`w-72 shrink-0 border-r backdrop-blur-xl flex flex-col min-h-0 overflow-hidden ${
        isDark ? 'bg-[#06090E] border-white/[0.06]' : 'bg-white/85 border-slate-200/80'
      }`}
    >
      <div
        className={`h-10 px-3.5 border-b flex items-center justify-between gap-2 shrink-0 ${
          isDark ? 'border-white/[0.06] bg-white/[0.02]' : 'border-slate-200/70 bg-slate-50/70'
        }`}
      >
        <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400 shrink-0">
          Workspace Explorer
        </span>
        <span
          title={branch ?? undefined}
          className={`text-[10px] font-semibold px-1.5 py-0.5 rounded truncate max-w-[110px] ${
            isDark ? 'bg-white/5 text-slate-300' : 'bg-slate-200/70 text-slate-600'
          }`}
        >
          {branch ?? 'detached'}
        </span>
      </div>

      <div className="flex-1 overflow-y-auto overflow-x-hidden p-2.5 space-y-3 text-[11px]">
        <section>
          <button
            type="button"
            aria-expanded={openGroups.components}
            onClick={() => toggleGroup('components')}
            className={groupButtonClass}
          >
            <span className="flex items-center gap-1 min-w-0">
              {openGroups.components ? (
                <ChevronDown className="w-3 h-3 shrink-0" />
              ) : (
                <ChevronRight className="w-3 h-3 shrink-0" />
              )}
              <span className="truncate">Components (.ael/)</span>
            </span>
            <span className="tabular-nums">{components.length}</span>
          </button>
          {openGroups.components && (
            <div className="mt-1 space-y-0.5 pl-1.5">
              {specQuery.isPending && (
                <div className="px-2 py-1.5 text-[10px] text-slate-400">Loading Components…</div>
              )}
              {snapshot && components.length === 0 && (
                <div className="px-2 py-1.5 text-[10px] text-slate-400">No Components.</div>
              )}
              {components.map((component) => {
                const presentation = buildArchNodeCardData(
                  component,
                  bindingByComponentId.get(component.id),
                )
                const active =
                  selectedEntity?.type === 'component' && selectedEntity.id === component.id
                const impacted = impactedComponentIds.has(component.id)
                return (
                  <button
                    key={component.id}
                    type="button"
                    aria-pressed={active}
                    data-testid={`ide-tree-component-${component.id}`}
                    onClick={() => onSelectEntity({ type: 'component', id: component.id })}
                    className={`${itemBaseClass} ${
                      active
                        ? isDark
                          ? 'bg-indigo-500/20 text-indigo-200 border-indigo-400/30'
                          : 'bg-indigo-50 text-indigo-700 border-indigo-200/80 font-semibold'
                        : isDark
                          ? 'text-slate-300 hover:bg-white/5'
                          : 'text-slate-700 hover:bg-slate-100/80'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <CompIcon
                        type={presentation.icon}
                        className={`w-3.5 h-3.5 shrink-0 ${
                          impacted
                            ? 'text-amber-500'
                            : active
                              ? isDark
                                ? 'text-indigo-300'
                                : 'text-indigo-600'
                              : 'text-slate-400'
                        }`}
                      />
                      <span className="truncate">{presentation.label}</span>
                    </span>
                    {impacted && (
                      <span
                        title="Impacted by active PR"
                        className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0"
                      />
                    )}
                  </button>
                )
              })}
            </div>
          )}
        </section>

        <section>
          <button
            type="button"
            aria-expanded={openGroups.prs}
            onClick={() => toggleGroup('prs')}
            className={groupButtonClass}
          >
            <span className="flex items-center gap-1 min-w-0">
              {openGroups.prs ? (
                <ChevronDown className="w-3 h-3 shrink-0" />
              ) : (
                <ChevronRight className="w-3 h-3 shrink-0" />
              )}
              <span className="truncate">Pull Requests</span>
            </span>
            <span className="tabular-nums">{pullRequests.length}</span>
          </button>
          {openGroups.prs && (
            <div className="mt-1 space-y-0.5 pl-1.5">
              {githubQuery.isPending && (
                <div className="px-2 py-1.5 text-[10px] text-slate-400">Loading Pull Requests…</div>
              )}
              {githubQuery.isSuccess && pullRequests.length === 0 && (
                <div className="px-2 py-1.5 text-[10px] text-slate-400">No Pull Requests.</div>
              )}
              {pullRequests.map((pullRequest) => {
                const active =
                  selectedEntity?.type === 'pr' && selectedEntity.id === String(pullRequest.number)
                return (
                  <button
                    key={pullRequest.number}
                    type="button"
                    aria-pressed={active}
                    data-testid={`ide-tree-pr-${pullRequest.number}`}
                    onClick={() => {
                      setOverlayPrNumber(pullRequest.number)
                      onSelectEntity({ type: 'pr', id: String(pullRequest.number) })
                    }}
                    className={`${itemBaseClass} ${
                      active
                        ? isDark
                          ? 'bg-amber-500/20 text-amber-200 border-amber-400/30'
                          : 'bg-amber-50 text-amber-900 border-amber-200/80 font-semibold'
                        : isDark
                          ? 'text-slate-300 hover:bg-white/5'
                          : 'text-slate-700 hover:bg-slate-100/80'
                    }`}
                  >
                    <span className="flex items-center gap-1.5 min-w-0">
                      <GitPullRequest className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      <span className="text-[10px] text-slate-400 tabular-nums shrink-0">
                        #{pullRequest.number}
                      </span>
                      <span className="truncate">{pullRequest.title}</span>
                    </span>
                    <span className="text-[9.5px] text-emerald-500 shrink-0 tabular-nums">
                      +{pullRequest.additions}
                    </span>
                  </button>
                )
              })}
            </div>
          )}
        </section>

        <section>
          <button
            type="button"
            aria-expanded={openGroups.adrs}
            onClick={() => toggleGroup('adrs')}
            className={groupButtonClass}
          >
            <span className="flex items-center gap-1 min-w-0">
              {openGroups.adrs ? (
                <ChevronDown className="w-3 h-3 shrink-0" />
              ) : (
                <ChevronRight className="w-3 h-3 shrink-0" />
              )}
              <span className="truncate">ADRs ({adrDirectory ? `${adrDirectory}/` : 'auto'})</span>
            </span>
            <span className="tabular-nums">{adrs.length}</span>
          </button>
          {openGroups.adrs && (
            <div className="mt-1 space-y-0.5 pl-1.5">
              {adrListQuery.isPending && (
                <div className="px-2 py-1.5 text-[10px] text-slate-400">Loading ADRs…</div>
              )}
              {adrListQuery.isSuccess && adrs.length === 0 && (
                <div className="px-2 py-1.5 text-[10px] text-slate-400">No ADRs.</div>
              )}
              {adrs.map((adr) => {
                const active = selectedEntity?.type === 'adr' && selectedEntity.id === adr.id
                return (
                  <button
                    key={adr.id}
                    type="button"
                    aria-pressed={active}
                    data-testid={`ide-tree-adr-${adr.id}`}
                    onClick={() => onSelectEntity({ type: 'adr', id: adr.id })}
                    className={`${itemBaseClass} ${
                      active
                        ? isDark
                          ? 'bg-indigo-500/20 text-indigo-200 border-indigo-400/30'
                          : 'bg-indigo-50 text-indigo-700 border-indigo-200/80 font-semibold'
                        : isDark
                          ? 'text-slate-300 hover:bg-white/5'
                          : 'text-slate-700 hover:bg-slate-100/80'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <FileText className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                      <span className="text-[10px] font-bold shrink-0">{adr.id}</span>
                      <span className="truncate text-slate-400">{adr.title}</span>
                    </span>
                    {adr.componentWarnings.length > 0 && (
                      <span
                        title={`Unknown component id: ${adr.componentWarnings
                          .map((warning) => warning.componentId)
                          .join(', ')}`}
                        className="ml-auto shrink-0 text-amber-500"
                      >
                        <AlertTriangle className="w-3 h-3" />
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          )}
        </section>

        <section>
          <button
            type="button"
            aria-expanded={openGroups.issues}
            onClick={() => toggleGroup('issues')}
            className={groupButtonClass}
          >
            <span className="flex items-center gap-1 min-w-0">
              {openGroups.issues ? (
                <ChevronDown className="w-3 h-3 shrink-0" />
              ) : (
                <ChevronRight className="w-3 h-3 shrink-0" />
              )}
              <span className="truncate">Issues</span>
            </span>
            <span className="tabular-nums">{issues.length}</span>
          </button>
          {openGroups.issues && (
            <div className="mt-1 space-y-0.5 pl-1.5">
              {githubQuery.isPending && (
                <div className="px-2 py-1.5 text-[10px] text-slate-400">Loading Issues…</div>
              )}
              {githubQuery.isSuccess && issues.length === 0 && (
                <div className="px-2 py-1.5 text-[10px] text-slate-400">No Issues.</div>
              )}
              {issues.map((issue) => {
                const active =
                  selectedEntity?.type === 'issue' && selectedEntity.id === String(issue.number)
                return (
                  <button
                    key={issue.number}
                    type="button"
                    aria-pressed={active}
                    data-testid={`ide-tree-issue-${issue.number}`}
                    onClick={() => onSelectEntity({ type: 'issue', id: String(issue.number) })}
                    className={`${itemBaseClass} ${
                      active
                        ? isDark
                          ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/30'
                          : 'bg-emerald-50 text-emerald-800 border-emerald-200/80 font-semibold'
                        : isDark
                          ? 'text-slate-300 hover:bg-white/5'
                          : 'text-slate-700 hover:bg-slate-100/80'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <CircleDot className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      <span className="text-[10px] text-slate-400 tabular-nums shrink-0">
                        #{issue.number}
                      </span>
                      <span className="truncate">{issue.title}</span>
                    </span>
                  </button>
                )
              })}
            </div>
          )}
        </section>
      </div>
    </aside>
  )
}
