import type { GithubPullFile, GithubPullRequest } from '@shared-contracts/domain'
import { useQuery } from '@tanstack/react-query'
import {
  AlertTriangle,
  CircleDot,
  ExternalLink,
  FileText,
  GitCommit,
  GitPullRequest,
  Network,
  ShieldCheck,
} from 'lucide-react'
import { useMemo } from 'react'
import { AdrDecisionCards, MarkdownDocument } from '@/entities/adr'
import { buildArchNodeCardData } from '@/entities/arch-node'
import { ChangedFileRow, ImpactedComponentsList, UnmappedFilesGroup } from '@/entities/pull-request'
import { orpc } from '@/shared/api'
import { useUIEnv } from '@/shared/config'
import { CompIcon, StatusPill } from '@/shared/ui'
import type { IdeEntitySelection } from '@/widgets/ide-explorer'

export interface IdeDetailViewerProps {
  workspaceId: string
  entity: IdeEntitySelection | null
  onSelectEntity: (entity: IdeEntitySelection) => void
}

function formatTimestamp(value: string | null): string {
  if (!value) {
    return 'unknown'
  }
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString()
}

function fileStatusLabel(file: GithubPullFile): string {
  return file.status === 'renamed' && file.previousFilename
    ? `renamed from ${file.previousFilename}`
    : file.status
}

function DetailEmptyState({ isDark }: { isDark: boolean }) {
  return (
    <div
      data-testid="ide-detail-empty"
      className={`h-full min-h-48 flex flex-col items-center justify-center gap-1.5 text-center ${
        isDark ? 'text-[#8FAAB8]' : 'text-slate-500'
      }`}
    >
      <Network className="w-5 h-5 opacity-60" />
      <p className="text-[12px] font-semibold">Select an item from Workspace Explorer</p>
      <p className="text-[10.5px] text-slate-400">
        Components, Pull Requests, ADRs, and Issues open here.
      </p>
    </div>
  )
}

function ComponentDetail({
  workspaceId,
  componentId,
  onSelectEntity,
}: {
  workspaceId: string
  componentId: string
  onSelectEntity: (entity: IdeEntitySelection) => void
}) {
  const { isDark } = useUIEnv()
  const specQuery = useQuery(orpc.ael.spec.queryOptions({ input: { id: workspaceId } }))
  const linksQuery = useQuery(orpc.links.resolve.queryOptions({ input: { id: workspaceId } }))
  const componentAdrsQuery = useQuery(
    orpc.componentLinks.componentAdrs.queryOptions({
      input: { id: workspaceId, componentId },
    }),
  )
  const snapshot = specQuery.data?.status === 'ready' ? specQuery.data.snapshot : null
  const component = snapshot?.components.find((entry) => entry.id === componentId) ?? null
  const binding = snapshot?.bindings.find((entry) => entry.componentId === componentId)
  const invariants =
    snapshot?.invariants.filter((invariant) => invariant.scope.includes(componentId)) ?? []
  const presentation = component ? buildArchNodeCardData(component, binding) : null
  const linkedPullRequests = (linksQuery.data?.pullRequests ?? []).filter((pullRequest) =>
    pullRequest.impactedComponentIds.includes(componentId),
  )

  if (specQuery.isPending) {
    return <p className="text-[11px] text-slate-400">Loading Component…</p>
  }
  if (!component || !presentation) {
    return <p className="text-[11px] text-slate-400">Component not found in the AEL Spec.</p>
  }

  const surfaceCard = isDark
    ? 'bg-[#090D14] border-white/[0.06]'
    : 'bg-slate-50/90 border-slate-200/80'

  return (
    <div data-testid="ide-component-detail" className="max-w-4xl min-w-0 space-y-4">
      <div
        className={`flex items-start justify-between gap-4 pb-4 border-b ${
          isDark ? 'border-white/[0.06]' : 'border-slate-200/80'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <span
            className={`p-2.5 rounded-xl bg-gradient-to-br ${presentation.iconGradient} text-white shadow-sm shrink-0`}
          >
            <CompIcon type={presentation.icon} className="w-5 h-5" />
          </span>
          <div className="min-w-0">
            <h2
              className={`text-[15px] font-bold tracking-[-0.02em] break-words ${
                isDark ? 'text-[#F0F9FC]' : 'text-slate-900'
              }`}
            >
              {presentation.label}
            </h2>
            <p className={`text-[11px] break-all ${isDark ? 'text-[#8FAAB8]' : 'text-slate-500'}`}>
              {presentation.type} ·{' '}
              <span className={isDark ? 'text-indigo-300' : 'text-indigo-600'}>
                {presentation.pathGlob}
              </span>
            </p>
          </div>
        </div>
        <span
          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[10px] font-semibold shrink-0 ${
            isDark
              ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
              : 'bg-emerald-50 border-emerald-200 text-emerald-700'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          .ael/ verified
        </span>
      </div>

      <p
        className={`text-[12px] leading-relaxed break-words ${
          isDark ? 'text-slate-300' : 'text-slate-600'
        }`}
      >
        {component.description ?? component.statement}
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <section className={`p-3.5 rounded-xl border min-w-0 ${surfaceCard}`}>
          <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400 mb-2">
            .ael/ Invariants
          </div>
          {invariants.length === 0 ? (
            <p className="text-[10.5px] text-slate-400">No Invariants scoped to this Component.</p>
          ) : (
            <ul className="space-y-1.5 text-[11px]">
              {invariants.map((invariant) => (
                <li
                  key={invariant.id}
                  className={`flex items-start gap-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                  <span className="min-w-0 break-words">
                    <span className="font-semibold block">{invariant.title || invariant.id}</span>
                    <span className="block opacity-80">{invariant.statement}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className={`p-3.5 rounded-xl border min-w-0 space-y-3 ${surfaceCard}`}>
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400 mb-1.5">
              Linked ADRs
            </div>
            {(componentAdrsQuery.data?.adrs ?? []).length === 0 ? (
              <p className="text-[10.5px] text-slate-400">No ADRs link this Component.</p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {(componentAdrsQuery.data?.adrs ?? []).map((adr) => (
                  <button
                    key={adr.id}
                    type="button"
                    data-testid={`ide-component-linked-adr-${adr.id}`}
                    onClick={() => onSelectEntity({ type: 'adr', id: adr.id })}
                    className={`px-2 py-1 rounded-md border text-[11px] font-semibold cursor-pointer ${
                      isDark
                        ? 'bg-indigo-500/15 hover:bg-indigo-500/25 border-indigo-500/30 text-indigo-300'
                        : 'bg-white hover:bg-indigo-50 border-slate-200 text-indigo-700'
                    }`}
                  >
                    {adr.id}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400 mb-1.5">
              Linked PRs
            </div>
            {linksQuery.isPending ? (
              <p className="text-[10.5px] text-slate-400">Loading linked PRs…</p>
            ) : linkedPullRequests.length === 0 ? (
              <p className="text-[10.5px] text-slate-400">
                No Pull Requests impact this Component.
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {linkedPullRequests.map((pullRequest) => (
                  <button
                    key={pullRequest.number}
                    type="button"
                    data-testid={`ide-component-linked-pr-${pullRequest.number}`}
                    onClick={() => onSelectEntity({ type: 'pr', id: String(pullRequest.number) })}
                    className={`px-2 py-1 rounded-md border text-[11px] font-semibold cursor-pointer tabular-nums ${
                      isDark
                        ? 'bg-amber-500/15 hover:bg-amber-500/25 border-amber-500/30 text-amber-300'
                        : 'bg-amber-50 hover:bg-amber-100 border-amber-200 text-amber-800'
                    }`}
                  >
                    PR #{pullRequest.number}
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}

function PullRequestDetail({
  workspaceId,
  pullRequestNumber,
  onSelectEntity,
}: {
  workspaceId: string
  pullRequestNumber: number
  onSelectEntity: (entity: IdeEntitySelection) => void
}) {
  const { isDark } = useUIEnv()
  const githubQuery = useQuery(orpc.github.list.queryOptions({ input: { id: workspaceId } }))
  const filesQuery = useQuery(
    orpc.github.pullRequestFiles.queryOptions({
      input: { id: workspaceId, number: pullRequestNumber },
    }),
  )
  const impactQuery = useQuery(
    orpc.impact.pullRequest.queryOptions({
      input: { id: workspaceId, number: pullRequestNumber },
    }),
  )
  const specQuery = useQuery(orpc.ael.spec.queryOptions({ input: { id: workspaceId } }))
  const linksQuery = useQuery(orpc.links.resolve.queryOptions({ input: { id: workspaceId } }))
  const pullRequest: GithubPullRequest | null =
    githubQuery.data?.pullRequests.find((entry) => entry.number === pullRequestNumber) ?? null
  const snapshot = specQuery.data?.status === 'ready' ? specQuery.data.snapshot : null
  const componentLabels = useMemo(
    () =>
      new Map(
        (snapshot?.components ?? []).map((component) => [
          component.id,
          component.title || component.id,
        ]),
      ),
    [snapshot],
  )
  const componentIdsByFile = useMemo(() => {
    const map = new Map<string, string[]>()
    for (const impacted of impactQuery.data?.impactedComponents ?? []) {
      for (const file of impacted.files) {
        const ids = map.get(file.filename) ?? []
        if (!ids.includes(impacted.componentId)) {
          ids.push(impacted.componentId)
        }
        map.set(file.filename, ids)
      }
    }
    return map
  }, [impactQuery.data])
  const unmappedFilenames = useMemo(
    () => new Set((impactQuery.data?.unmappedFiles ?? []).map((file) => file.filename)),
    [impactQuery.data],
  )
  const impactedComponents = useMemo(
    () =>
      (impactQuery.data?.impactedComponents ?? []).map((impacted) => ({
        componentId: impacted.componentId,
        label: componentLabels.get(impacted.componentId) ?? impacted.componentId,
        fileCount: impacted.fileCount,
        additions: impacted.additions,
        deletions: impacted.deletions,
      })),
    [componentLabels, impactQuery.data],
  )
  const links = linksQuery.data?.pullRequests.find((entry) => entry.number === pullRequestNumber)
  const files = filesQuery.data?.files ?? []

  if (githubQuery.isPending) {
    return <p className="text-[11px] text-slate-400">Loading Pull Request…</p>
  }
  if (!pullRequest) {
    return (
      <p className="text-[11px] text-slate-400">Pull Request #{pullRequestNumber} not found.</p>
    )
  }
  const cardClass = isDark
    ? 'bg-[#090D14] border-white/[0.06]'
    : 'bg-slate-50/90 border-slate-200/80'
  const amberBadge = isDark
    ? 'bg-amber-500/15 border-amber-500/30 text-amber-300'
    : 'bg-amber-50 border-amber-200 text-amber-800'

  return (
    <div data-testid="ide-pr-detail" className="max-w-4xl min-w-0 space-y-5">
      <div
        className={`flex flex-wrap items-start justify-between gap-4 pb-4 border-b ${
          isDark ? 'border-white/[0.06]' : 'border-slate-200/80'
        }`}
      >
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
            <StatusPill status={pullRequest.state === 'open' ? 'Open' : 'Closed'} />
            <span className="text-[11px] font-bold tabular-nums text-slate-400">
              PR #{pullRequest.number}
            </span>
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10.5px] max-w-full ${
                isDark
                  ? 'bg-[#0E141E] border-white/[0.07] text-[#D6EEF5]'
                  : 'bg-slate-100 border-slate-200 text-slate-700'
              }`}
            >
              <GitCommit className="w-3 h-3 text-slate-400 shrink-0" />
              <span className="truncate">
                {pullRequest.headRef} → {pullRequest.baseRef}
              </span>
            </span>
          </div>
          <h2
            className={`text-[15px] font-bold tracking-[-0.02em] break-words ${
              isDark ? 'text-[#F0F9FC]' : 'text-slate-900'
            }`}
          >
            {pullRequest.title}
          </h2>
          <p className="text-[11px] mt-1 tabular-nums text-slate-400">
            @{pullRequest.authorLogin} ·{' '}
            <span className="text-emerald-500 font-semibold">+{pullRequest.additions}</span>{' '}
            <span className="text-rose-400 font-semibold">-{pullRequest.deletions}</span> ·{' '}
            {pullRequest.changedFiles} files · {formatTimestamp(pullRequest.updatedAt)}
          </p>
        </div>
      </div>

      <p
        className={`text-[12px] leading-relaxed whitespace-pre-line break-words ${
          isDark ? 'text-[#C2DCE6]' : 'text-slate-600'
        }`}
      >
        {pullRequest.body.trim().length > 0 ? pullRequest.body : 'No description provided.'}
      </p>

      <section className="space-y-2">
        <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400">
          Changed Files ({filesQuery.data?.files.length ?? pullRequest.changedFiles})
        </div>
        {filesQuery.isPending && (
          <div
            className={`rounded-xl border p-4 text-center text-[11px] text-slate-400 ${cardClass}`}
          >
            Loading changed files…
          </div>
        )}
        {filesQuery.isError && (
          <div
            role="status"
            className={`rounded-xl border p-4 text-center text-[11px] text-rose-500 ${cardClass}`}
          >
            Failed to load changed files.
          </div>
        )}
        {filesQuery.isSuccess && files.length === 0 && (
          <div
            className={`rounded-xl border p-4 text-center text-[11px] text-slate-400 ${cardClass}`}
          >
            No changed files reported.
          </div>
        )}
        {files.length > 0 && (
          <div
            className={`rounded-xl border divide-y overflow-hidden tabular-nums ${
              isDark
                ? 'bg-[#090D14] border-white/[0.06] divide-white/[0.05]'
                : 'bg-white border-slate-200/80 divide-slate-100'
            }`}
          >
            {files.map((file) => {
              const componentIds = componentIdsByFile.get(file.filename) ?? []
              const isUnmapped = unmappedFilenames.has(file.filename)
              return (
                <ChangedFileRow
                  key={file.filename}
                  path={file.filename}
                  adds={`+${file.additions}`}
                  dels={`-${file.deletions}`}
                  statusLabel={fileStatusLabel(file)}
                  testId={`ide-pr-changed-file-${file.filename}`}
                  targetNodeSlot={
                    componentIds.length > 0 ? (
                      <button
                        type="button"
                        onClick={() =>
                          onSelectEntity({ type: 'component', id: componentIds[0] ?? '' })
                        }
                        className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[10px] font-semibold max-w-[180px] truncate cursor-pointer ${amberBadge}`}
                        title={componentIds
                          .map((componentId) => componentLabels.get(componentId) ?? componentId)
                          .join(', ')}
                      >
                        {componentIds
                          .map((componentId) => componentLabels.get(componentId) ?? componentId)
                          .join(', ')}
                      </button>
                    ) : isUnmapped ? (
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[10px] font-semibold ${amberBadge}`}
                      >
                        Unmapped
                      </span>
                    ) : undefined
                  }
                />
              )
            })}
          </div>
        )}
      </section>

      <section className="space-y-2">
        <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400">
          Impacted Components ({impactQuery.data?.impactedComponents.length ?? 0})
        </div>
        {impactQuery.isPending && (
          <div
            className={`rounded-xl border p-4 text-center text-[11px] text-slate-400 ${cardClass}`}
          >
            Evaluating PR impact…
          </div>
        )}
        {impactQuery.isError && (
          <div
            role="status"
            className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-[10.5px] ${amberBadge}`}
          >
            <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>Could not evaluate PR impact against the AEL Spec.</span>
          </div>
        )}
        {impactQuery.isSuccess && <ImpactedComponentsList components={impactedComponents} />}
      </section>

      {impactQuery.isSuccess && <UnmappedFilesGroup files={impactQuery.data.unmappedFiles} />}

      <section className="space-y-2">
        <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400">
          Linked ADRs (route: via impacted Component / referenced in body)
        </div>
        {(links?.adrs ?? []).length === 0 ? (
          <p className="text-[10.5px] text-slate-400">No linked ADRs.</p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {(links?.adrs ?? []).map((adr) => (
              <button
                key={adr.adrId}
                type="button"
                data-testid={`ide-pr-linked-adr-${adr.adrId}`}
                onClick={() => onSelectEntity({ type: 'adr', id: adr.adrId })}
                className={`px-2.5 py-1 rounded-lg border text-[10.5px] font-semibold cursor-pointer ${
                  isDark
                    ? 'bg-indigo-500/15 hover:bg-indigo-500/25 border-indigo-500/30 text-indigo-300'
                    : 'bg-indigo-50 hover:bg-indigo-100 border-indigo-200 text-indigo-700'
                }`}
              >
                {adr.adrId} · {adr.title}
              </button>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-2">
        <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400">
          Closing Issues
        </div>
        {(links?.closingIssueNumbers ?? []).length === 0 ? (
          <p className="text-[10.5px] text-slate-400">No Closing References.</p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {(links?.closingIssueNumbers ?? []).map((number) => (
              <button
                key={number}
                type="button"
                onClick={() => onSelectEntity({ type: 'issue', id: String(number) })}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[10.5px] font-semibold cursor-pointer tabular-nums ${
                  isDark
                    ? 'bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-500/30 text-emerald-300'
                    : 'bg-emerald-50 hover:bg-emerald-100 border-emerald-200 text-emerald-800'
                }`}
              >
                <CircleDot className="w-3 h-3" />#{number}
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

function AdrDetail({
  workspaceId,
  adrId,
  onSelectEntity,
}: {
  workspaceId: string
  adrId: string
  onSelectEntity: (entity: IdeEntitySelection) => void
}) {
  const { isDark } = useUIEnv()
  const detailQuery = useQuery(orpc.adr.detail.queryOptions({ input: { id: workspaceId, adrId } }))
  const linkedComponentsQuery = useQuery(
    orpc.componentLinks.adrComponents.queryOptions({ input: { id: workspaceId, adrId } }),
  )
  const linksQuery = useQuery(orpc.links.resolve.queryOptions({ input: { id: workspaceId } }))
  const detail = detailQuery.data
  const warnings = detail?.componentWarnings ?? []
  const warningIds = new Set(warnings.map((warning) => warning.componentId))
  const linkedComponents = new Map(
    (linkedComponentsQuery.data?.components ?? []).map((component) => [
      component.componentId,
      component,
    ]),
  )
  const linkedPullRequests =
    linksQuery.data?.adrs.find((entry) => entry.adrId === adrId)?.pullRequestNumbers ?? []
  const relatedPrs = (linksQuery.data?.pullRequests ?? []).filter((pullRequest) =>
    linkedPullRequests.includes(pullRequest.number),
  )

  if (detailQuery.isPending) {
    return <p className="text-[11px] text-slate-400">Loading ADR…</p>
  }
  if (detailQuery.isError || !detail) {
    return <p className="text-[11px] text-rose-500">Failed to load ADR.</p>
  }

  return (
    <div data-testid="ide-adr-detail" className="max-w-4xl min-w-0 space-y-4">
      {warnings.length > 0 && (
        <div
          role="status"
          data-testid="ide-adr-component-warning"
          className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-[10.5px] leading-relaxed ${
            isDark
              ? 'bg-amber-500/10 border-amber-400/30 text-amber-200'
              : 'bg-amber-50 border-amber-200 text-amber-900'
          }`}
        >
          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>
            Unknown component id: {warnings.map((warning) => warning.componentId).join(', ')} — not
            defined in the AEL Spec.
          </span>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400">
          Component Links
        </span>
        {detail.components.length === 0 && (
          <span className="text-[10.5px] text-slate-400">No linked components.</span>
        )}
        {detail.components.map((componentId) => {
          const linked = linkedComponents.get(componentId)
          if (!linked) {
            const unknown = warningIds.has(componentId)
            return (
              <span
                key={componentId}
                data-testid={`ide-adr-component-${componentId}`}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10.5px] font-medium ${
                  unknown
                    ? isDark
                      ? 'bg-amber-500/15 border-amber-500/35 text-amber-300'
                      : 'bg-amber-50 border-amber-200 text-amber-900'
                    : isDark
                      ? 'bg-[#161E31] border-white/10 text-slate-400'
                      : 'bg-slate-100 border-slate-200 text-slate-500'
                }`}
              >
                {componentId}
              </span>
            )
          }
          return (
            <button
              key={componentId}
              type="button"
              data-testid={`ide-adr-component-${componentId}`}
              onClick={() => onSelectEntity({ type: 'component', id: componentId })}
              className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border text-[10.5px] font-medium cursor-pointer ${
                isDark
                  ? 'bg-[#161E31] hover:bg-indigo-500/20 border-white/10 text-slate-300 hover:text-indigo-300'
                  : 'bg-slate-100 hover:bg-indigo-50 border-slate-200 text-slate-700 hover:text-indigo-700'
              }`}
            >
              <Network className="w-3 h-3" />
              <span className="font-semibold">{linked.title || componentId}</span>
              <span className="font-mono opacity-70">{componentId}</span>
            </button>
          )
        })}
        {relatedPrs.map((pullRequest) => (
          <button
            key={pullRequest.number}
            type="button"
            data-testid={`ide-adr-linked-pr-${pullRequest.number}`}
            onClick={() => onSelectEntity({ type: 'pr', id: String(pullRequest.number) })}
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10.5px] font-semibold cursor-pointer tabular-nums ${
              isDark
                ? 'bg-amber-500/15 hover:bg-amber-500/25 border-amber-500/30 text-amber-300'
                : 'bg-amber-50 hover:bg-amber-100 border-amber-200 text-amber-800'
            }`}
          >
            <GitPullRequest className="w-3 h-3" />#{pullRequest.number}
          </button>
        ))}
      </div>

      {detail.parsed ? (
        <AdrDecisionCards adr={detail} />
      ) : (
        <MarkdownDocument content={detail.content} diagrams={detail.diagrams} />
      )}
    </div>
  )
}

function IssueDetail({
  workspaceId,
  issueNumber,
  onSelectEntity,
}: {
  workspaceId: string
  issueNumber: number
  onSelectEntity: (entity: IdeEntitySelection) => void
}) {
  const { isDark } = useUIEnv()
  const githubQuery = useQuery(orpc.github.list.queryOptions({ input: { id: workspaceId } }))
  const detailQuery = useQuery(
    orpc.github.issueDetail.queryOptions({ input: { id: workspaceId, number: issueNumber } }),
  )
  const linksQuery = useQuery(orpc.links.resolve.queryOptions({ input: { id: workspaceId } }))
  const summary = githubQuery.data?.issues.find((issue) => issue.number === issueNumber) ?? null
  const detail = detailQuery.data ?? summary
  const links = linksQuery.data?.issues.find((issue) => issue.number === issueNumber)

  if (githubQuery.isPending) {
    return <p className="text-[11px] text-slate-400">Loading Issue…</p>
  }
  if (!detail) {
    return <p className="text-[11px] text-slate-400">Issue #{issueNumber} not found.</p>
  }
  const labels = detail.labels

  return (
    <div data-testid="ide-issue-detail" className="max-w-3xl min-w-0 space-y-4">
      <div
        className={`flex items-start justify-between gap-4 pb-4 border-b ${
          isDark ? 'border-white/[0.06]' : 'border-slate-200/80'
        }`}
      >
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
            <StatusPill status={detail.state === 'open' ? 'Open' : 'Closed'} />
            <span className="text-[11px] font-bold tabular-nums text-slate-400">
              Issue #{detail.number}
            </span>
            <span className="text-[10.5px] text-slate-400">@{detail.authorLogin}</span>
          </div>
          <h2
            className={`text-[15px] font-bold tracking-[-0.02em] break-words ${
              isDark ? 'text-[#F0F9FC]' : 'text-slate-900'
            }`}
          >
            {detail.title}
          </h2>
        </div>
        <a
          href={detail.htmlUrl}
          onClick={(event) => event.preventDefault()}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[11px] font-semibold shrink-0 ${
            isDark
              ? 'bg-[#161E31] border-white/10 text-slate-200'
              : 'bg-white border-slate-200 text-slate-700'
          }`}
        >
          GitHub
          <ExternalLink className="w-3 h-3 text-slate-400" />
        </a>
      </div>

      <p
        className={`text-[12px] leading-relaxed whitespace-pre-line break-words ${
          isDark ? 'text-slate-300' : 'text-slate-600'
        }`}
      >
        {detail.body.trim().length > 0 ? detail.body : 'No description provided.'}
      </p>

      {labels.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {labels.map((label) => (
            <span
              key={label}
              className={`px-2 py-0.5 rounded-full border text-[10px] font-medium ${
                isDark
                  ? 'bg-[#161E31] border-white/10 text-slate-300'
                  : 'bg-slate-100 border-slate-200 text-slate-600'
              }`}
            >
              {label}
            </span>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 pt-1">
        {(links?.closingPullRequestNumbers ?? []).map((number) => (
          <button
            key={number}
            type="button"
            data-testid={`ide-issue-closing-pr-${number}`}
            onClick={() => onSelectEntity({ type: 'pr', id: String(number) })}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer tabular-nums ${
              isDark
                ? 'bg-amber-500/15 hover:bg-amber-500/25 border-amber-500/30 text-amber-300'
                : 'bg-amber-50 hover:bg-amber-100 border-amber-200 text-amber-800'
            }`}
          >
            <GitPullRequest className="w-3 h-3" />
            Inspect PR #{number} →
          </button>
        ))}
        {(links?.adrs ?? []).map((adr) => (
          <button
            key={adr.adrId}
            type="button"
            data-testid={`ide-issue-linked-adr-${adr.adrId}`}
            onClick={() => onSelectEntity({ type: 'adr', id: adr.adrId })}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer ${
              isDark
                ? 'bg-indigo-500/15 hover:bg-indigo-500/25 border-indigo-500/30 text-indigo-300'
                : 'bg-indigo-50 hover:bg-indigo-100 border-indigo-200 text-indigo-700'
            }`}
          >
            <FileText className="w-3 h-3" />
            {adr.adrId}
          </button>
        ))}
      </div>

      {(links?.impactedComponentIds ?? []).length > 0 && (
        <div className="space-y-1.5">
          <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400">
            Impacted Components
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(links?.impactedComponentIds ?? []).map((componentId) => (
              <button
                key={componentId}
                type="button"
                onClick={() => onSelectEntity({ type: 'component', id: componentId })}
                className={`px-2 py-1 rounded-md border text-[10.5px] font-semibold cursor-pointer ${
                  isDark
                    ? 'bg-white/5 hover:bg-white/10 border-white/10 text-slate-300'
                    : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700'
                }`}
              >
                {componentId}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export function IdeDetailViewer({ workspaceId, entity, onSelectEntity }: IdeDetailViewerProps) {
  const { isDark } = useUIEnv()
  if (!entity) {
    return <DetailEmptyState isDark={isDark} />
  }
  if (entity.type === 'component') {
    return (
      <ComponentDetail
        key={`component:${entity.id}`}
        workspaceId={workspaceId}
        componentId={entity.id}
        onSelectEntity={onSelectEntity}
      />
    )
  }
  if (entity.type === 'pr') {
    const number = Number(entity.id)
    if (!Number.isInteger(number) || number <= 0) {
      return <DetailEmptyState isDark={isDark} />
    }
    return (
      <PullRequestDetail
        key={`pr:${number}`}
        workspaceId={workspaceId}
        pullRequestNumber={number}
        onSelectEntity={onSelectEntity}
      />
    )
  }
  if (entity.type === 'adr') {
    return (
      <AdrDetail
        key={`adr:${entity.id}`}
        workspaceId={workspaceId}
        adrId={entity.id}
        onSelectEntity={onSelectEntity}
      />
    )
  }
  const issueNumber = Number(entity.id)
  if (!Number.isInteger(issueNumber) || issueNumber <= 0) {
    return <DetailEmptyState isDark={isDark} />
  }
  return (
    <IssueDetail
      key={`issue:${issueNumber}`}
      workspaceId={workspaceId}
      issueNumber={issueNumber}
      onSelectEntity={onSelectEntity}
    />
  )
}
