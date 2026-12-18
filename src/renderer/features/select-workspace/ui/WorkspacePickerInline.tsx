import type { Workspace } from '@shared-contracts/domain'
import { Clock, FolderGit2, FolderOpen, GitBranch, Search, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { filterWorkspaces, formatLastOpened, getWorkspaceDisplayName } from '@/entities/workspace'
import { useUIEnv } from '@/shared/config'

export interface WorkspacePickerInlineProps {
  workspaces: readonly Workspace[]
  onOpenWorkspace: (workspace: Workspace) => void
  onUnregisterWorkspace?: ((workspace: Workspace) => void) | undefined
  initialFocusedWorkspaceId?: string | undefined
}

export function WorkspacePickerInline({
  workspaces,
  onOpenWorkspace,
  onUnregisterWorkspace,
  initialFocusedWorkspaceId,
}: WorkspacePickerInlineProps) {
  const { isDark } = useUIEnv()
  const [query, setQuery] = useState('')
  const [focusId, setFocusId] = useState(initialFocusedWorkspaceId ?? workspaces[0]?.id ?? '')

  const filtered = useMemo(() => filterWorkspaces(workspaces, query), [workspaces, query])
  const focused = filtered.find((workspace) => workspace.id === focusId) ?? filtered[0]

  return (
    <div
      className={`w-full rounded-2xl border overflow-hidden ${
        isDark ? 'bg-[#080C12] border-white/[0.10]' : 'bg-white border-slate-200 shadow-sm'
      }`}
    >
      <div className={`px-4 py-3 border-b ${isDark ? 'border-white/[0.06]' : 'border-slate-100'}`}>
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Filter workspaces by name, branch, or local path..."
            aria-label="Filter workspaces"
            className={`w-full h-8 pl-9 pr-3 rounded-xl border text-[11px] focus:outline-none ${
              isDark
                ? 'bg-[#030508] border-white/[0.08] text-[#F0F9FC] placeholder:text-[#5B7785] focus:border-[#2B8B84]'
                : 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400 focus:border-[#2B8B84]'
            }`}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12">
        <div
          className={`md:col-span-7 p-3 space-y-2 border-b md:border-b-0 md:border-r max-h-[46vh] overflow-y-auto ${
            isDark ? 'border-white/[0.06]' : 'border-slate-100'
          }`}
        >
          {filtered.map((workspace) => {
            const isFocused = workspace.id === focused?.id
            return (
              <button
                key={workspace.id}
                type="button"
                onClick={() => setFocusId(workspace.id)}
                onDoubleClick={() => onOpenWorkspace(workspace)}
                className={`w-full text-left p-3 rounded-xl border transition-all cursor-pointer ${
                  isFocused
                    ? isDark
                      ? 'bg-[#0E1824] border-[#2B8B84]/80'
                      : 'bg-[#BBE9F4]/22 border-[#2B8B84]'
                    : isDark
                      ? 'bg-[#0B1018] border-white/[0.06] hover:border-white/[0.14]'
                      : 'bg-slate-50/70 border-slate-200/80 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <div className="flex items-center gap-2 min-w-0">
                    <FolderGit2 className="w-4 h-4 text-[#2B8B84] shrink-0" />
                    <span className="text-[11.5px] font-bold truncate">
                      {getWorkspaceDisplayName(workspace)}
                    </span>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border text-[9.5px] max-w-[160px] shrink-0 ${
                      isDark
                        ? 'bg-[#05080D] border-white/[0.07] text-[#8FAAB8]'
                        : 'bg-white border-slate-200 text-slate-500'
                    }`}
                  >
                    <GitBranch className="w-2.5 h-2.5 text-[#2B8B84] shrink-0" />
                    <span className="truncate">
                      {workspace.issueIntegrationEnabled ? 'GitHub' : 'Local'}
                    </span>
                  </span>
                </div>
                <div
                  className={`text-[10px] truncate ${isDark ? 'text-[#8FAAB8]' : 'text-slate-500'}`}
                >
                  {workspace.localPath}
                </div>
                <div className="flex items-center gap-2 mt-2 text-[10px] text-slate-400 tabular-nums-strict">
                  <Clock className="w-3 h-3 text-[#2B8B84]" />
                  <span>{formatLastOpened(workspace.lastOpenedAt)}</span>
                </div>
              </button>
            )
          })}
          {filtered.length === 0 && (
            <div className="py-10 text-center text-[11px] text-slate-400">
              No workspaces match &ldquo;{query}&rdquo;.
            </div>
          )}
        </div>

        <div
          className={`md:col-span-5 p-3.5 flex flex-col justify-between gap-3 ${
            isDark ? 'bg-[#05080D]' : 'bg-slate-50/60'
          }`}
        >
          {focused ? (
            <>
              <div className="space-y-3">
                <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                  Workspace Preview
                </div>
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-[11px] font-semibold min-w-0">
                    <FolderOpen className="w-3.5 h-3.5 text-[#2B8B84] shrink-0" />
                    <span className="truncate">{getWorkspaceDisplayName(focused)}</span>
                  </div>
                  <div
                    className={`pl-5 text-[10.5px] break-all ${
                      isDark ? 'text-[#8FAAB8]' : 'text-slate-600'
                    }`}
                  >
                    {focused.localPath}
                  </div>
                  <div
                    className={`pl-5 text-[10.5px] ${isDark ? 'text-[#8FAAB8]' : 'text-slate-600'}`}
                  >
                    Issue / PR:{' '}
                    {focused.issueIntegrationEnabled ? 'Enabled' : 'Disabled (non-GitHub origin)'}
                  </div>
                  <div
                    className={`pl-5 text-[10.5px] ${isDark ? 'text-[#8FAAB8]' : 'text-slate-600'}`}
                  >
                    Last opened: {formatLastOpened(focused.lastOpenedAt)}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => onOpenWorkspace(focused)}
                  className="w-full py-2 px-3 rounded-xl text-[#F0F9FC] text-[11px] font-semibold cursor-pointer hover:brightness-110 truncate"
                  style={{ background: 'linear-gradient(135deg, #2B8B84 0%, #243D78 100%)' }}
                >
                  Open {focused.name} -&gt;
                </button>
                {onUnregisterWorkspace && (
                  <button
                    type="button"
                    onClick={() => onUnregisterWorkspace(focused)}
                    className={`w-full py-1.5 px-3 rounded-xl border text-[10.5px] font-semibold cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                      isDark
                        ? 'bg-[#120B0B] hover:bg-rose-500/15 border-rose-400/20 text-rose-300'
                        : 'bg-white hover:bg-rose-50 border-rose-200 text-rose-600'
                    }`}
                  >
                    <Trash2 className="w-3 h-3" />
                    Unregister Workspace
                  </button>
                )}
              </div>
            </>
          ) : (
            <div className="py-8 text-center text-[11px] text-slate-400">
              No workspace selected.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
