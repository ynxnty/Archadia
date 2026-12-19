import type { GithubPullFile, GithubPullRequest } from '@shared-contracts/domain'
import { useMutation, useQuery } from '@tanstack/react-query'
import { AlertTriangle, ExternalLink, GitCommit, GitPullRequest, X } from 'lucide-react'
import { useEffect, useMemo } from 'react'
import { ChangedFileRow, ImpactedComponentsList, UnmappedFilesGroup } from '@/entities/pull-request'
import { orpc, rpcClient } from '@/shared/api'
import { useUIEnv } from '@/shared/config'
import { StatusPill } from '@/shared/ui'
import { AdrLinkList, ClosingReferenceChips, ComponentLinkChips } from '@/widgets/entity-links'

export interface PrDetailModalProps {
  workspaceId: string
  pr: GithubPullRequest | null
  onOpenAdr?: ((adrId: string) => void) | undefined
  onOpenIssue?: ((issueNumber: number) => void) | undefined
  onOpenComponent?: ((componentId: string) => void) | undefined
  onClose: () => void
}

function formatTimestamp(value: string | null): string {
  if (!value) {
    return 'unknown'
  }
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString()
}

function filesTabUrl(htmlUrl: string): string {
  return `${htmlUrl.replace(/\/+$/, '')}/files`
}

function fileStatusLabel(file: GithubPullFile): string {
  return file.status === 'renamed' && file.previousFilename
    ? `renamed from ${file.previousFilename}`
    : file.status
}

function PrDetailModalContent({
  workspaceId,
  pr,
  onOpenAdr,
  onOpenIssue,
  onOpenComponent,
  onClose,
}: {
  workspaceId: string
  pr: GithubPullRequest
  onOpenAdr?: ((adrId: string) => void) | undefined
  onOpenIssue?: ((issueNumber: number) => void) | undefined
  onOpenComponent?: ((componentId: string) => void) | undefined
  onClose: () => void
}) {
  const { isDark, triggerToast } = useUIEnv()
  const filesQuery = useQuery(
    orpc.github.pullRequestFiles.queryOptions({
      input: { id: workspaceId, number: pr.number },
    }),
  )
  const impactQuery = useQuery(
    orpc.impact.pullRequest.queryOptions({
      input: { id: workspaceId, number: pr.number },
    }),
  )
  const linksQuery = useQuery(orpc.links.resolve.queryOptions({ input: { id: workspaceId } }))
  const specQuery = useQuery(
    orpc.ael.spec.queryOptions({
      input: { id: workspaceId },
    }),
  )
  const openExternalMutation = useMutation({
    mutationFn: (url: string) => rpcClient.external.openUrl({ url }),
    onError: () => triggerToast('Could not open GitHub link', { tone: 'error' }),
  })

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const files = filesQuery.data?.files ?? []
  const exceedsFileLimit = filesQuery.data?.exceedsFileLimit ?? false
  const componentLabels = useMemo(() => {
    const snapshot = specQuery.data?.status === 'ready' ? specQuery.data.snapshot : null
    return new Map(
      (snapshot?.components ?? []).map((component) => [
        component.id,
        component.title || component.id,
      ]),
    )
  }, [specQuery.data])
  const componentIdsByFile = useMemo(() => {
    const map = new Map<string, string[]>()
    for (const impacted of impactQuery.data?.impactedComponents ?? []) {
      for (const file of impacted.files) {
        const componentIds = map.get(file.filename) ?? []
        if (!componentIds.includes(impacted.componentId)) {
          componentIds.push(impacted.componentId)
        }
        map.set(file.filename, componentIds)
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
  const links = linksQuery.data?.pullRequests.find((entry) => entry.number === pr.number)
  const componentLabelMap = componentLabels
  const cardClass = isDark
    ? 'bg-[#090D14] border-white/[0.06]'
    : 'bg-slate-50/90 border-slate-200/80'
  const componentBadgeClass = isDark
    ? 'bg-amber-500/15 border-amber-500/30 text-amber-300'
    : 'bg-amber-50 border-amber-200 text-amber-800'

  return (
    <div
      className={`fixed inset-0 z-50 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 ${
        isDark ? 'bg-black/75' : 'bg-slate-900/45'
      }`}
    >
      <button
        type="button"
        aria-label="Close PR detail backdrop"
        onClick={onClose}
        className="absolute inset-0 cursor-default"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`PR #${pr.number} detail`}
        data-testid="pr-detail-modal"
        className={`relative w-full max-w-3xl max-h-[86vh] rounded-2xl border shadow-2xl flex flex-col overflow-hidden ${
          isDark
            ? 'bg-[#080C12] border-white/[0.10] text-[#F0F9FC]'
            : 'bg-white border-slate-200 text-slate-900'
        }`}
      >
        <div
          className={`px-6 py-4 border-b flex items-start justify-between gap-4 shrink-0 ${
            isDark ? 'bg-[#0B1018] border-white/[0.06]' : 'bg-slate-50 border-slate-200'
          }`}
        >
          <div className="flex items-center gap-2 flex-wrap">
            <StatusPill status={pr.state === 'open' ? 'Open' : 'Closed'} />
            <span className="inline-flex items-center gap-1 text-[11px] font-bold tabular-nums text-slate-400">
              <GitPullRequest className="w-3 h-3" />
              PR #{pr.number}
            </span>
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10.5px] max-w-full truncate ${
                isDark
                  ? 'bg-[#0E141E] border-white/[0.07] text-[#D6EEF5]'
                  : 'bg-white border-slate-200 text-slate-700'
              }`}
            >
              <GitCommit className="w-3 h-3 text-slate-400 shrink-0" />
              <span className="truncate">
                {pr.headRef} → {pr.baseRef}
              </span>
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close PR detail"
            className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
              isDark
                ? 'bg-[#1E293B] hover:bg-[#334155] border-white/10 text-slate-300'
                : 'bg-white hover:bg-slate-100 border-slate-200 text-slate-600'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div
          className={`flex-1 overflow-y-auto px-6 py-5 space-y-5 ${
            isDark ? 'bg-[#030508]' : 'bg-slate-50/70'
          }`}
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <h2 className="text-[15px] font-bold tracking-[-0.02em] break-words">{pr.title}</h2>
              <p className="text-[11px] mt-1 tabular-nums text-slate-400">
                @{pr.authorLogin} ·{' '}
                <span className="text-emerald-500 font-semibold">+{pr.additions}</span>{' '}
                <span className="text-rose-400 font-semibold">-{pr.deletions}</span> ·{' '}
                {pr.changedFiles} files · {formatTimestamp(pr.updatedAt)}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                aria-label={`Open PR #${pr.number} on GitHub`}
                onClick={() => openExternalMutation.mutate(pr.htmlUrl)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                  isDark
                    ? 'bg-[#0E141E] hover:bg-[#15202E] border-white/[0.08] text-[#E8F6FA]'
                    : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700'
                }`}
              >
                GitHub PR
                <ExternalLink className="w-3 h-3 text-slate-400" />
              </button>
              <button
                type="button"
                aria-label={`Open PR #${pr.number} files tab on GitHub`}
                onClick={() => openExternalMutation.mutate(filesTabUrl(pr.htmlUrl))}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                  isDark
                    ? 'bg-[#0E141E] hover:bg-[#15202E] border-white/[0.08] text-[#E8F6FA]'
                    : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700'
                }`}
              >
                Files tab
                <ExternalLink className="w-3 h-3 text-slate-400" />
              </button>
            </div>
          </div>

          <p
            className={`text-[12px] leading-relaxed whitespace-pre-line break-words ${
              isDark ? 'text-[#C2DCE6]' : 'text-slate-600'
            }`}
          >
            {pr.body.trim().length > 0 ? pr.body : 'No description provided.'}
          </p>

          <div className="space-y-3">
            <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400">
              Changed Files ({filesQuery.data?.files.length ?? pr.changedFiles})
            </div>

            {exceedsFileLimit && (
              <div
                role="status"
                data-testid="pr-files-limit-warning"
                className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-[10.5px] leading-relaxed ${
                  isDark
                    ? 'bg-amber-500/10 border-amber-400/30 text-amber-200'
                    : 'bg-amber-50 border-amber-200 text-amber-900'
                }`}
              >
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>
                  This PR exceeds the 3,000-file GitHub API limit. Only the first 3,000 changed
                  files are shown and impact analysis may be incomplete.
                </span>
              </div>
            )}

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
                className={`rounded-xl border divide-y tabular-nums overflow-hidden ${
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
                      testId={`pr-changed-file-${file.filename}`}
                      targetNodeSlot={
                        componentIds.length > 0 ? (
                          <button
                            type="button"
                            onClick={() => {
                              const firstComponent = componentIds[0]
                              if (firstComponent) {
                                onOpenComponent?.(firstComponent)
                              }
                            }}
                            className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[10px] font-semibold max-w-[220px] truncate cursor-pointer ${componentBadgeClass}`}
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
                            className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[10px] font-semibold ${componentBadgeClass}`}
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
          </div>

          <div className="space-y-3">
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
                data-testid="pr-impact-error"
                className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-[10.5px] leading-relaxed ${
                  isDark
                    ? 'bg-amber-500/10 border-amber-400/30 text-amber-200'
                    : 'bg-amber-50 border-amber-200 text-amber-900'
                }`}
              >
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>Could not evaluate PR impact against the AEL Spec.</span>
              </div>
            )}
            {impactQuery.isSuccess && (
              <ImpactedComponentsList
                components={impactedComponents}
                onSelectComponent={onOpenComponent}
              />
            )}
          </div>

          {impactQuery.isSuccess && <UnmappedFilesGroup files={impactQuery.data.unmappedFiles} />}

          <div className="space-y-3" data-testid="pr-linked-adrs">
            <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400">
              Linked ADRs (route: via impacted Component / referenced in body)
            </div>
            {linksQuery.isPending && (
              <div
                className={`rounded-xl border p-4 text-center text-[11px] text-slate-400 ${cardClass}`}
              >
                Resolving links…
              </div>
            )}
            {linksQuery.isError && (
              <div role="status" className="text-[10.5px] text-amber-500">
                Could not resolve links.
              </div>
            )}
            {linksQuery.isSuccess && (
              <AdrLinkList
                links={links?.adrs ?? []}
                onOpenAdr={(adrId) => onOpenAdr?.(adrId)}
                onOpenComponent={onOpenComponent}
                testIdPrefix="pr-adr-link"
              />
            )}
          </div>

          <div className="space-y-2" data-testid="pr-closing-issues">
            <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400">
              Closing Issues
            </div>
            {linksQuery.isSuccess && (
              <ClosingReferenceChips
                issueNumbers={links?.closingIssueNumbers ?? []}
                onOpenIssue={onOpenIssue}
              />
            )}
          </div>

          <div className="space-y-2" data-testid="pr-impacted-component-links">
            <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400">
              Impacted Component Links
            </div>
            {linksQuery.isSuccess && (
              <ComponentLinkChips
                componentIds={links?.impactedComponentIds ?? []}
                labels={componentLabelMap}
                onOpenComponent={onOpenComponent}
                testIdPrefix="pr-impacted-component-link"
              />
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export function PrDetailModal({
  workspaceId,
  pr,
  onOpenAdr,
  onOpenIssue,
  onOpenComponent,
  onClose,
}: PrDetailModalProps) {
  if (pr === null) {
    return null
  }
  return (
    <PrDetailModalContent
      key={pr.number}
      workspaceId={workspaceId}
      pr={pr}
      onOpenAdr={onOpenAdr}
      onOpenIssue={onOpenIssue}
      onOpenComponent={onOpenComponent}
      onClose={onClose}
    />
  )
}
