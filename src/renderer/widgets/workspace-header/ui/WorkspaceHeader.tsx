import type { GithubPullRequest, Workspace } from '@shared-contracts/domain'
import { ArrowLeft, FolderGit2, GitBranch, Search, Settings } from 'lucide-react'
import { AelStatusPill, type AelStatusSummary, getWorkspaceDisplayName } from '@/entities/workspace'
import { PrImpactDropdown } from '@/features/pr-impact-overlay'
import { type WorkbenchMode, WorkbenchModeSwitch } from '@/features/switch-workbench-mode'
import { useUIEnv } from '@/shared/config'

export interface WorkspaceHeaderProps {
  workspace: Workspace
  branch: string | null
  branchLoading?: boolean | undefined
  watcherConnected?: boolean | undefined
  adrDirectory?: string | null | undefined
  aelStatus?: AelStatusSummary | undefined
  pullRequests?: readonly GithubPullRequest[] | undefined
  mode: WorkbenchMode
  onModeChange: (mode: WorkbenchMode) => void
  onGoHome: () => void
  onOpenAdrSettings?: (() => void) | undefined
  onOpenCommandPalette?: (() => void) | undefined
}

export function WorkspaceHeader({
  workspace,
  branch,
  branchLoading = false,
  watcherConnected = false,
  adrDirectory = null,
  aelStatus,
  pullRequests = [],
  mode,
  onModeChange,
  onGoHome,
  onOpenAdrSettings,
  onOpenCommandPalette,
}: WorkspaceHeaderProps) {
  const { isDark, motionEnabled } = useUIEnv()
  const displayName = getWorkspaceDisplayName(workspace)
  const branchLabel = branchLoading ? '…' : (branch ?? 'detached')

  return (
    <header
      className={`h-12 shrink-0 backdrop-blur-xl border-b px-3.5 flex items-center justify-between gap-2.5 z-40 ${
        motionEnabled ? 'transition-colors duration-300' : ''
      } ${
        isDark
          ? 'bg-[#05080D]/92 border-white/[0.06] text-[#F0F9FC] shadow-[0_4px_24px_rgba(0,0,0,0.65)]'
          : 'bg-white/85 border-slate-200/85 text-slate-900 shadow-2xs'
      }`}
    >
      <div className="flex items-center gap-2 min-w-0">
        <button
          type="button"
          onClick={onGoHome}
          aria-label="Return to Home Screen"
          title="Return to Home Screen"
          className={`h-8 px-2.5 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0 ${
            motionEnabled ? 'transition-colors' : ''
          } ${
            isDark
              ? 'bg-[#0A0F17] hover:bg-[#111926] border-white/[0.07] text-[#C8E4EE]'
              : 'bg-white/90 hover:bg-slate-50 border-slate-200/90 text-slate-700'
          }`}
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Home</span>
        </button>

        <div
          className={`h-8 px-3 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-2 min-w-0 max-w-[340px] ${
            isDark
              ? 'bg-[#0A0F17] border-white/[0.07] text-[#F0F9FC]'
              : 'bg-white/90 border-slate-200/90 text-slate-900'
          }`}
        >
          <FolderGit2
            className={`w-3.5 h-3.5 shrink-0 ${isDark ? 'text-[#BBE9F4]' : 'text-[#2B8B84]'}`}
          />
          <span className="truncate" title={displayName}>
            {displayName}
          </span>
          <span className={`shrink-0 ${isDark ? 'text-slate-600' : 'text-slate-300'}`}>/</span>
          <GitBranch
            className={`w-3 h-3 shrink-0 ${isDark ? 'text-[#8FAAB8]' : 'text-slate-500'}`}
          />
          <span
            data-testid="workspace-branch"
            title={branch ?? undefined}
            className={`inline-block max-w-[160px] truncate font-medium ${
              isDark ? 'text-[#8FAAB8]' : 'text-slate-500'
            }`}
          >
            {branchLabel}
          </span>
        </div>

        {aelStatus && <AelStatusPill status={aelStatus} testId="workspace-ael-status" />}

        {watcherConnected && (
          <span
            data-testid="workspace-watcher-status"
            className={`hidden sm:inline-flex items-center gap-1.5 px-2 py-1 rounded-full border text-[10px] font-semibold ${
              isDark
                ? 'bg-[#2B8B84]/15 border-[#2B8B84]/25 text-[#BBE9F4]'
                : 'bg-emerald-50/90 border-emerald-200/80 text-emerald-700'
            }`}
          >
            <span className="relative flex h-2 w-2">
              {motionEnabled && (
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#BBE9F4] opacity-75" />
              )}
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[#2B8B84]" />
            </span>
            Watcher
          </span>
        )}
      </div>

      <div className="flex items-center justify-center shrink-0">
        <WorkbenchModeSwitch value={mode} onChange={onModeChange} />
      </div>

      <div className="flex items-center justify-end gap-1.5 shrink-0">
        <PrImpactDropdown key={workspace.id} pullRequests={pullRequests} />
        {onOpenAdrSettings && (
          <button
            type="button"
            onClick={onOpenAdrSettings}
            aria-label="Open ADR Directory Settings"
            title={`ADR Directory (${adrDirectory ? `${adrDirectory}/` : 'auto'})`}
            className={`h-8 px-2.5 rounded-lg border text-[10.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
              motionEnabled ? 'transition-colors' : ''
            } ${
              isDark
                ? 'bg-[#0A0F17] hover:bg-[#111926] border-white/[0.07] text-[#C8E4EE]'
                : 'bg-white/90 hover:bg-slate-50 border-slate-200/90 text-slate-700'
            }`}
          >
            <Settings className="w-3.5 h-3.5 text-[#2B8B84]" />
            <span className="hidden sm:inline">ADR dir</span>
          </button>
        )}
        {onOpenCommandPalette && (
          <button
            type="button"
            onClick={onOpenCommandPalette}
            aria-label="Open command palette"
            title="Open command palette (⌘K)"
            className={`h-8 px-2.5 rounded-lg border text-[11px] flex items-center gap-1.5 cursor-pointer ${
              motionEnabled ? 'transition-colors duration-300' : ''
            } ${
              isDark
                ? 'bg-[#0A0F17] hover:bg-[#111926] border-white/[0.07] text-[#E8F6FA]'
                : 'bg-white/90 hover:bg-slate-50 border-slate-200 text-slate-500'
            }`}
          >
            <Search className="w-3.5 h-3.5 text-[#7D9CA8]" />
            <kbd className="text-[10px] font-semibold">⌘K</kbd>
          </button>
        )}
      </div>
    </header>
  )
}
