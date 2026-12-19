import type { AdrLinkRoute, LinkedAdr } from '@shared-contracts/domain'
import { CircleDot, FileText, GitPullRequest, Network } from 'lucide-react'
import { useUIEnv } from '@/shared/config'

export interface AdrLinkListProps {
  links: readonly LinkedAdr[]
  onOpenAdr: (adrId: string) => void
  onOpenComponent?: ((componentId: string) => void) | undefined
  testIdPrefix?: string | undefined
}

function routeLabel(route: AdrLinkRoute): string {
  switch (route.via) {
    case 'component':
      return 'Via Component'
    case 'body':
      return 'Referenced in body'
    case 'pull-request':
      return 'Via Pull Request'
  }
}

export function AdrLinkList({
  links,
  onOpenAdr,
  onOpenComponent,
  testIdPrefix = 'linked-adr',
}: AdrLinkListProps) {
  const { isDark } = useUIEnv()
  if (links.length === 0) {
    return <p className="text-[10.5px] text-slate-400">No linked ADRs.</p>
  }

  return (
    <div className="space-y-2">
      {links.map((link) => (
        <div
          key={link.adrId}
          data-testid={`${testIdPrefix}-${link.adrId}`}
          className={`p-2.5 rounded-xl border space-y-2 ${
            isDark ? 'bg-[#0A0F17]/80 border-white/[0.06]' : 'bg-slate-50/80 border-slate-200/80'
          }`}
        >
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <button
              type="button"
              data-testid={`${testIdPrefix}-open-${link.adrId}`}
              onClick={() => onOpenAdr(link.adrId)}
              className={`px-2 py-0.5 rounded-md border text-[10.5px] font-bold shrink-0 cursor-pointer ${
                isDark
                  ? 'bg-indigo-500/15 hover:bg-indigo-500/25 border-indigo-400/30 text-indigo-300'
                  : 'bg-indigo-50 hover:bg-indigo-100 border-indigo-200 text-indigo-700'
              }`}
            >
              {link.adrId}
            </button>
            <span
              title={link.title}
              className={`text-[11px] truncate ${isDark ? 'text-slate-300' : 'text-slate-700'}`}
            >
              {link.title}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {link.routes.map((route) => {
              const routeKey = `${route.via}:${route.components.join(',')}:${route.references.join(',')}:${route.pullRequestNumbers.join(',')}`
              const detail =
                route.via === 'component'
                  ? route.components.length > 0
                    ? route.components.slice(0, 3).join(', ') +
                      (route.components.length > 3 ? ` +${route.components.length - 3}` : '')
                    : 'none'
                  : route.via === 'body'
                    ? route.references.join(', ')
                    : route.pullRequestNumbers.map((number) => `PR #${number}`).join(', ')
              if (route.via === 'component') {
                const componentNodes = (
                  <>
                    <Network className="w-3 h-3 shrink-0" />
                    <span className="shrink-0">{routeLabel(route)}</span>
                    <span className="truncate opacity-80">{detail}</span>
                  </>
                )
                const title = `Linked via impacted Component: ${route.components.join(', ')}`
                const badgeClass = `inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[9.5px] font-semibold max-w-full ${
                  isDark
                    ? 'bg-indigo-500/10 border-indigo-400/25 text-indigo-200'
                    : 'bg-indigo-50 border-indigo-200 text-indigo-700'
                }`
                if (onOpenComponent && route.components.length === 1 && route.components[0]) {
                  const componentId = route.components[0]
                  return (
                    <button
                      key={routeKey}
                      type="button"
                      title={title}
                      data-testid={`${testIdPrefix}-${link.adrId}-route-component`}
                      onClick={() => onOpenComponent(componentId)}
                      className={`${badgeClass} cursor-pointer`}
                    >
                      {componentNodes}
                    </button>
                  )
                }
                return (
                  <span
                    key={routeKey}
                    title={title}
                    data-testid={`${testIdPrefix}-${link.adrId}-route-component`}
                    className={badgeClass}
                  >
                    {componentNodes}
                  </span>
                )
              }
              return (
                <span
                  key={routeKey}
                  title={
                    route.via === 'body'
                      ? `Referenced in PR body: ${route.references.join(', ')}`
                      : `Linked via Pull Request: ${detail}`
                  }
                  data-testid={`${testIdPrefix}-${link.adrId}-route-${route.via}`}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[9.5px] font-semibold max-w-full ${
                    isDark
                      ? 'bg-sky-500/10 border-sky-400/25 text-sky-200'
                      : 'bg-sky-50 border-sky-200 text-sky-800'
                  }`}
                >
                  {route.via === 'body' ? (
                    <FileText className="w-3 h-3 shrink-0" />
                  ) : (
                    <GitPullRequest className="w-3 h-3 shrink-0" />
                  )}
                  <span className="shrink-0">{routeLabel(route)}</span>
                  <span className="truncate opacity-80">{detail}</span>
                </span>
              )
            })}
          </div>
        </div>
      ))}
    </div>
  )
}

export interface EntityLinkLinkProps {
  onOpen?: ((kind: 'component' | 'pr' | 'issue' | 'adr', id: string) => void) | undefined
}

export interface ClosingReferenceChipsProps {
  pullRequestNumbers?: readonly number[] | undefined
  issueNumbers?: readonly number[] | undefined
  onOpenPullRequest?: ((number: number) => void) | undefined
  onOpenIssue?: ((number: number) => void) | undefined
}

export function ClosingReferenceChips({
  pullRequestNumbers = [],
  issueNumbers = [],
  onOpenPullRequest,
  onOpenIssue,
}: ClosingReferenceChipsProps) {
  const { isDark } = useUIEnv()
  if (pullRequestNumbers.length === 0 && issueNumbers.length === 0) {
    return <p className="text-[10.5px] text-slate-400">No Closing References.</p>
  }
  const amberClass = `inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[10.5px] font-semibold cursor-pointer tabular-nums ${
    isDark
      ? 'bg-amber-500/15 hover:bg-amber-500/25 border-amber-500/30 text-amber-300'
      : 'bg-amber-50 hover:bg-amber-100 border-amber-200 text-amber-800'
  }`
  const emeraldClass = `inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[10.5px] font-semibold cursor-pointer tabular-nums ${
    isDark
      ? 'bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-500/30 text-emerald-300'
      : 'bg-emerald-50 hover:bg-emerald-100 border-emerald-200 text-emerald-800'
  }`

  return (
    <div className="flex flex-wrap gap-1.5">
      {pullRequestNumbers.map((number) => (
        <button
          key={`pr-${number}`}
          type="button"
          data-testid={`closing-pr-${number}`}
          onClick={() => onOpenPullRequest?.(number)}
          className={amberClass}
        >
          <GitPullRequest className="w-3 h-3" />
          PR #{number}
        </button>
      ))}
      {issueNumbers.map((number) => (
        <button
          key={`issue-${number}`}
          type="button"
          data-testid={`closing-issue-${number}`}
          onClick={() => onOpenIssue?.(number)}
          className={emeraldClass}
        >
          <CircleDot className="w-3 h-3" />
          Issue #{number}
        </button>
      ))}
    </div>
  )
}

export interface ComponentLinkChipsProps {
  componentIds: readonly string[]
  labels?: ReadonlyMap<string, string> | undefined
  onOpenComponent?: ((componentId: string) => void) | undefined
  testIdPrefix?: string | undefined
}

export function ComponentLinkChips({
  componentIds,
  labels,
  onOpenComponent,
  testIdPrefix = 'linked-component',
}: ComponentLinkChipsProps) {
  const { isDark } = useUIEnv()
  if (componentIds.length === 0) {
    return <p className="text-[10.5px] text-slate-400">No linked Components.</p>
  }
  return (
    <div className="flex flex-wrap gap-1.5">
      {componentIds.map((componentId) => (
        <button
          key={componentId}
          type="button"
          data-testid={`${testIdPrefix}-${componentId}`}
          onClick={() => onOpenComponent?.(componentId)}
          className={`px-2.5 py-1 rounded-lg border text-[10.5px] font-semibold cursor-pointer ${
            isDark
              ? 'bg-white/5 hover:bg-white/10 border-white/10 text-slate-300'
              : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700'
          }`}
        >
          {labels?.get(componentId) ?? componentId}
        </button>
      ))}
    </div>
  )
}
