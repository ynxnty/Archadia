import type { Workspace } from '@shared-contracts/domain'
import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowUpRight, Compass, FolderGit2, Plus, Search, Sparkles, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import {
  filterWorkspaces,
  getWorkspaceDisplayName,
  RecentWorkspaceStrip,
} from '@/entities/workspace'
import { RegisterRepoCard } from '@/features/register-workspace'
import { WorkspacePickerInline } from '@/features/select-workspace'
import { orpc, rpcClient } from '@/shared/api'
import { useUIEnv } from '@/shared/config'
import { AmbientMeshBackdrop } from '@/shared/ui'
import { ArchadiaAsciiLogo, EmblemAsciiArt, FloatingHomeTopBar } from '@/widgets/home-hero'
import { HomeEmptyState } from './HomeEmptyState'

export interface HomePageProps {
  onRegisterWorkspace?: (() => void) | undefined
  onOpenWorkspace?: ((workspace: Workspace) => void) | undefined
  onOpenAuth?: (() => void) | undefined
}

export function HomePage({ onRegisterWorkspace, onOpenWorkspace, onOpenAuth }: HomePageProps = {}) {
  const { isDark, motionEnabled, toggleMotion, triggerToast } = useUIEnv()
  const queryClient = useQueryClient()
  const versionQuery = useQuery(orpc.app.version.queryOptions())
  const updatesQuery = useQuery(orpc.app.updates.check.queryOptions())
  const authStatusQuery = useQuery(orpc.auth.status.queryOptions())
  const workspacesQuery = useQuery(orpc.workspace.list.queryOptions())
  const openPullRequestCountsQuery = useQuery(orpc.github.openPullRequestCounts.queryOptions())
  const workspaces = workspacesQuery.data ?? []
  const aelStatusQueries = useQueries({
    queries: workspaces.map((workspace) =>
      orpc.ael.status.queryOptions({ input: { id: workspace.id } }),
    ),
  })

  const checkUpdatesMutation = useMutation({
    mutationFn: () => rpcClient.app.updates.check({ force: true }),
    onSuccess: (result) => {
      queryClient.setQueryData(orpc.app.updates.check.queryOptions().queryKey, result)
      if (result.status === 'update-available' && result.latestVersion) {
        triggerToast(`Update available · v${result.latestVersion}`)
      } else if (result.status === 'up-to-date') {
        triggerToast(`Checked GitHub Releases · v${result.currentVersion} is latest`)
      } else {
        triggerToast('Could not check for updates', { tone: 'error' })
      }
    },
    onError: () => {
      triggerToast('Could not check for updates', { tone: 'error' })
    },
  })

  const [registerOpen, setRegisterOpen] = useState(false)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [filterQuery, setFilterQuery] = useState('')

  const aelStatuses = useMemo(
    () =>
      new Map(workspaces.map((workspace, index) => [workspace.id, aelStatusQueries[index]?.data])),
    [workspaces, aelStatusQueries],
  )
  const openPullRequestCounts = useMemo(
    () =>
      new Map(
        (openPullRequestCountsQuery.data ?? []).map((entry) => [
          entry.workspaceId,
          entry.openPullRequestCount,
        ]),
      ),
    [openPullRequestCountsQuery.data],
  )
  const filteredWorkspaces = useMemo(
    () => filterWorkspaces(workspaces, filterQuery),
    [workspaces, filterQuery],
  )

  const removeMutation = useMutation({
    mutationFn: (workspace: Workspace) => rpcClient.workspace.remove({ id: workspace.id }),
    onSuccess: (result, workspace) => {
      void queryClient.invalidateQueries({ queryKey: orpc.workspace.list.queryOptions().queryKey })
      if (result.removed) {
        triggerToast(`Unregistered ${getWorkspaceDisplayName(workspace)}`)
      } else {
        triggerToast('Workspace was already removed', { tone: 'error' })
      }
    },
    onError: () => {
      triggerToast('Failed to unregister workspace', { tone: 'error' })
    },
  })

  const requestRegister = () => {
    if (onRegisterWorkspace) {
      onRegisterWorkspace()
      return
    }
    setRegisterOpen(true)
  }

  const openWorkspace = (workspace: Workspace) => {
    setPickerOpen(false)
    onOpenWorkspace?.(workspace)
  }

  const unregisterWorkspace = (workspace: Workspace) => {
    removeMutation.mutate(workspace)
  }

  useEffect(() => {
    if (workspaces.length === 0) {
      setPickerOpen(false)
    }
  }, [workspaces.length])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'o') {
        event.preventDefault()
        if (workspaces.length > 0) {
          setPickerOpen(true)
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [workspaces.length])

  useEffect(() => {
    if (!registerOpen && !pickerOpen) {
      return
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setRegisterOpen(false)
        setPickerOpen(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [registerOpen, pickerOpen])

  const inputClass = isDark
    ? 'bg-[#030508] border-white/[0.08] text-[#F0F9FC] placeholder:text-[#5B7785] focus:border-[#2B8B84]'
    : 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400 focus:border-[#2B8B84]'

  return (
    <div
      className={`jb-home-root h-screen w-screen overflow-hidden flex flex-col antialiased select-none relative ${
        motionEnabled ? 'transition-colors duration-300' : ''
      } ${isDark ? 'bg-[#030508] text-[#F0F9FC]' : 'bg-[#F5F9FB] text-[#0F172A]'}`}
      style={{
        backgroundImage: isDark
          ? 'radial-gradient(circle, rgba(187,233,244,0.12) 1px, transparent 1px)'
          : 'radial-gradient(circle, rgba(36,61,120,0.13) 1px, transparent 1px)',
        backgroundSize: '22px 22px',
      }}
    >
      <h1 className="sr-only">Archadia</h1>
      <AmbientMeshBackdrop />

      <div className="absolute top-4 right-5 z-30 flex items-center">
        <FloatingHomeTopBar
          version={versionQuery.data}
          updateResult={updatesQuery.data}
          checkingForUpdates={updatesQuery.isFetching || checkUpdatesMutation.isPending}
          authStatus={authStatusQuery.data}
          onOpenAuth={onOpenAuth}
          onCheckForUpdates={() => checkUpdatesMutation.mutate()}
        />
      </div>

      <div className="relative z-10 flex-1 overflow-y-auto flex flex-col justify-between px-6 sm:px-10 pt-16 pb-6">
        <div className="max-w-2xl w-full mx-auto my-auto space-y-6">
          <EmblemAsciiArt />

          <div className="flex justify-center py-2">
            <ArchadiaAsciiLogo />
          </div>

          {workspaces.length === 0 ? (
            <HomeEmptyState onRegisterWorkspace={requestRegister} />
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setPickerOpen(true)}
                  className="group text-left p-3.5 rounded-2xl border border-[#BBE9F4]/30 text-[#F0F9FC] shadow-md hover:brightness-110 transition-all cursor-pointer active:scale-[0.99]"
                  style={{
                    background: 'linear-gradient(135deg, #2B8B84 0%, #243D78 100%)',
                  }}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <Compass className="w-4 h-4 text-[#BBE9F4]" />
                    <kbd className="text-[9.5px] font-semibold px-1.5 py-0.5 rounded bg-white/15 text-[#BBE9F4]">
                      ⌘O
                    </kbd>
                  </div>
                  <div className="text-[12px] font-bold">Open Archadia Workspace</div>
                  <div className="text-[10px] text-[#BBE9F4]/85 mt-0.5 truncate">
                    Choose local folder -&gt; Launch cockpit
                  </div>
                </button>

                <button
                  type="button"
                  onClick={requestRegister}
                  className={`group text-left p-3.5 rounded-2xl backdrop-blur-md border transition-all cursor-pointer active:scale-[0.99] ${
                    isDark
                      ? 'bg-[#080C12]/80 hover:bg-[#0D1520] border-white/[0.08] hover:border-[#2B8B84]'
                      : 'bg-white/80 hover:bg-white border-slate-200/80 hover:border-[#2B8B84] shadow-2xs'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <Plus className="w-4 h-4 text-[#2B8B84]" />
                    <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#2B8B84] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                  </div>
                  <div
                    className={`text-[12px] font-bold ${
                      isDark ? 'text-[#F0F9FC]' : 'text-slate-900'
                    }`}
                  >
                    Register Local Clone
                  </div>
                  <div
                    className={`text-[10px] mt-0.5 ${isDark ? 'text-[#8FAAB8]' : 'text-slate-500'}`}
                  >
                    Auto-watch .ael/ &amp; docs/adr
                  </div>
                </button>
              </div>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={filterQuery}
                  onChange={(event) => setFilterQuery(event.target.value)}
                  placeholder="Filter workspaces by name, branch, or local path..."
                  aria-label="Filter workspaces"
                  className={`w-full h-9 pl-9 pr-3 rounded-xl border text-[11px] focus:outline-none ${inputClass}`}
                />
              </div>

              <div className="space-y-2">
                {filteredWorkspaces.map((workspace) => (
                  <RecentWorkspaceStrip
                    key={workspace.id}
                    workspace={workspace}
                    openPullRequestCount={
                      openPullRequestCountsQuery.data
                        ? (openPullRequestCounts.get(workspace.id) ?? 0)
                        : undefined
                    }
                    aelStatus={aelStatuses.get(workspace.id)}
                    onOpen={openWorkspace}
                    onRemove={unregisterWorkspace}
                  />
                ))}
                {filteredWorkspaces.length === 0 && (
                  <div
                    className={`rounded-2xl border px-4 py-8 text-center text-[11px] ${
                      isDark
                        ? 'border-white/[0.08] bg-white/[0.025] text-[#8FAAB8]'
                        : 'border-slate-200/80 bg-white/70 text-slate-500'
                    }`}
                  >
                    No workspaces match &ldquo;{filterQuery}&rdquo;.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <div
          className={`max-w-2xl w-full mx-auto pt-4 flex flex-wrap items-center justify-between gap-3 text-[10px] ${
            isDark ? 'text-[#5B7785]' : 'text-slate-400'
          }`}
        >
          <div className="flex flex-wrap items-center gap-4">
            <span>
              <kbd className="font-semibold">⌘O</kbd> Select Workspace
            </span>
            <span>
              <kbd className="font-semibold">⌘⇧L</kbd> Toggle Light / Dark
            </span>
          </div>

          <button
            type="button"
            onClick={toggleMotion}
            className="inline-flex items-center gap-1 hover:text-[#2B8B84] cursor-pointer"
          >
            <Sparkles className="w-3 h-3" />
            Motion: {motionEnabled ? 'ON' : 'Static'}
          </button>
        </div>
      </div>

      {pickerOpen && workspaces.length > 0 && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            type="button"
            aria-label="Close workspace picker"
            onClick={() => setPickerOpen(false)}
            className={`absolute inset-0 backdrop-blur-xs cursor-default ${
              isDark ? 'bg-black/75' : 'bg-slate-900/35'
            }`}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Select Workspace Folder"
            className={`relative w-full max-w-3xl rounded-2xl border shadow-2xl overflow-hidden flex flex-col max-h-[82vh] ${
              motionEnabled ? 'animate-pop-in' : ''
            } ${
              isDark
                ? 'bg-[#080C12] border-white/[0.10] text-[#F0F9FC]'
                : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            <div
              className={`px-5 py-4 border-b flex items-center justify-between gap-3 shrink-0 ${
                isDark ? 'border-white/[0.06] bg-[#0B1018]' : 'border-slate-100 bg-slate-50/80'
              }`}
            >
              <div className="flex items-center gap-2">
                <FolderGit2 className="w-4 h-4 text-[#2B8B84]" />
                <h2 className="text-[13px] font-bold">Select Workspace Folder</h2>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-semibold tabular-nums-strict ${
                    isDark ? 'bg-[#121D2B] text-[#BBE9F4]' : 'bg-slate-200/80 text-slate-600'
                  }`}
                >
                  {workspaces.length}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPickerOpen(false)
                    setRegisterOpen(true)
                  }}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[10.5px] font-semibold cursor-pointer ${
                    isDark
                      ? 'bg-[#2B8B84]/20 hover:bg-[#2B8B84]/30 border-[#BBE9F4]/25 text-[#BBE9F4]'
                      : 'bg-[#BBE9F4]/35 hover:bg-[#BBE9F4]/55 border-[#2B8B84]/35 text-[#243D78]'
                  }`}
                >
                  <Plus className="w-3 h-3" />
                  Add Local Folder
                </button>
                <button
                  type="button"
                  onClick={() => setPickerOpen(false)}
                  aria-label="Close workspace picker"
                  className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-4 overflow-y-auto">
              <WorkspacePickerInline
                workspaces={workspaces}
                onOpenWorkspace={openWorkspace}
                onUnregisterWorkspace={unregisterWorkspace}
              />
            </div>
          </div>
        </div>
      )}

      {registerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            type="button"
            aria-label="Close registration dialog"
            onClick={() => setRegisterOpen(false)}
            className={`absolute inset-0 backdrop-blur-xs cursor-default ${
              isDark ? 'bg-black/75' : 'bg-slate-900/35'
            }`}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Register Local Git Clone"
            className="relative w-full max-w-md"
          >
            <RegisterRepoCard
              onRegistered={() => setRegisterOpen(false)}
              onOpenWorkspace={openWorkspace}
              onCancel={() => setRegisterOpen(false)}
            />
          </div>
        </div>
      )}
    </div>
  )
}
