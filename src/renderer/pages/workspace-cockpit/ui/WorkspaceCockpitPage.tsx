import { useQuery } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { UnauthenticatedIssuePrNotice } from '@/features/manage-github-auth'
import { AdrDirectorySettings } from '@/features/override-adr-directory'
import type { WorkbenchMode } from '@/features/switch-workbench-mode'
import { orpc, useWorkspaceWatch } from '@/shared/api'
import { useUIEnv } from '@/shared/config'
import { useArchitectureCanvasStore } from '@/widgets/architecture-canvas'
import { SpatialCanvas } from '@/widgets/spatial-canvas'
import { SplitPaneIde, useSplitPaneStore } from '@/widgets/split-pane-ide'
import {
  AdrDetailModal,
  type WorkspaceDrawerKind,
  WorkspaceDrawers,
} from '@/widgets/workspace-drawers'
import { WorkspaceHeader } from '@/widgets/workspace-header'

export interface WorkspaceCockpitPageProps {
  workspaceId: string
}

export function WorkspaceCockpitPage({ workspaceId }: WorkspaceCockpitPageProps) {
  const { isDark } = useUIEnv()
  const navigate = useNavigate()
  const [mode, setMode] = useState<WorkbenchMode>('spatial')
  const [activeDrawer, setActiveDrawer] = useState<WorkspaceDrawerKind | null>(null)
  const [selectedAdrId, setSelectedAdrId] = useState<string | null>(null)
  const [adrSettingsOpen, setAdrSettingsOpen] = useState(false)
  const workspacesQuery = useQuery(orpc.workspace.list.queryOptions())
  const workspace = workspacesQuery.data?.find((entry) => entry.id === workspaceId)
  const branchQuery = useQuery({
    ...orpc.workspace.currentBranch.queryOptions({ input: { id: workspaceId } }),
    enabled: workspace !== undefined,
  })
  const authStatusQuery = useQuery(orpc.auth.status.queryOptions())
  const adrDirectoryQuery = useQuery({
    ...orpc.adr.directory.queryOptions({ input: { id: workspaceId } }),
    enabled: workspace !== undefined,
  })
  const aelStatusQuery = useQuery({
    ...orpc.ael.status.queryOptions({ input: { id: workspaceId } }),
    enabled: workspace !== undefined,
  })
  const githubItemsQuery = useQuery({
    ...orpc.github.list.queryOptions({ input: { id: workspaceId } }),
    enabled: workspace !== undefined,
  })
  const authStatus = authStatusQuery.data
  const { connected: watcherConnected } = useWorkspaceWatch(workspaceId)
  const navigateToComponent = (componentId: string) => {
    setSelectedAdrId(null)
    setMode('spatial')
    const canvasState = useArchitectureCanvasStore.getState()
    canvasState.setDiagramMode('architecture')
    canvasState.focusComponent(componentId)
  }
  const openComponentInIde = (componentId: string) => {
    setSelectedAdrId(null)
    useSplitPaneStore.getState().selectComponent(componentId)
    setMode('ide')
  }

  if (!workspace) {
    return (
      <section className="min-h-screen flex flex-col items-center justify-center gap-4 p-8">
        {workspacesQuery.isPending ? (
          <h1 className="text-xl font-bold tracking-tight">Loading workspace…</h1>
        ) : (
          <h1 className="text-xl font-bold tracking-tight">Workspace not found</h1>
        )}
        <Link to="/" className="text-xs font-semibold underline">
          Back to home
        </Link>
      </section>
    )
  }

  return (
    <div
      className={`h-screen w-screen flex flex-col overflow-hidden antialiased ${
        isDark ? 'bg-[#030508] text-[#F0F9FC]' : 'bg-[#F5F9FB] text-slate-900'
      }`}
    >
      <WorkspaceHeader
        workspace={workspace}
        branch={branchQuery.data?.branch ?? null}
        branchLoading={branchQuery.isPending}
        watcherConnected={watcherConnected}
        adrDirectory={adrDirectoryQuery.data?.directory ?? null}
        aelStatus={aelStatusQuery.data}
        pullRequests={githubItemsQuery.data?.pullRequests ?? []}
        mode={mode}
        onModeChange={setMode}
        onGoHome={() => {
          void navigate({ to: '/' })
        }}
        onOpenAdrSettings={() => setAdrSettingsOpen(true)}
      />

      <div className="relative flex-1 min-h-0 flex flex-col">
        {authStatus && !authStatus.authenticated && (
          <div className="p-4 pb-0 shrink-0">
            <UnauthenticatedIssuePrNotice
              status={authStatus}
              onOpenAuth={() => {
                void navigate({ to: '/github-auth' })
              }}
            />
          </div>
        )}

        {mode === 'spatial' ? (
          <SpatialCanvas
            workspaceId={workspaceId}
            onOpenAdr={(adrId) => {
              setSelectedAdrId(adrId)
            }}
            onOpenInIde={openComponentInIde}
          />
        ) : (
          <SplitPaneIde
            workspaceId={workspaceId}
            branch={branchQuery.data?.branch ?? null}
            onMaximizeToSpatial={() => setMode('spatial')}
          />
        )}

        {mode === 'spatial' && (
          <WorkspaceDrawers
            workspaceId={workspaceId}
            active={activeDrawer}
            onActiveChange={setActiveDrawer}
            onOpenAdr={(adrId) => {
              setActiveDrawer(null)
              setSelectedAdrId(adrId)
            }}
          />
        )}
      </div>

      <AdrDetailModal
        workspaceId={workspaceId}
        adrId={selectedAdrId}
        onNavigateToComponent={navigateToComponent}
        onClose={() => setSelectedAdrId(null)}
      />

      {adrSettingsOpen && (
        <AdrDirectorySettings workspaceId={workspaceId} onClose={() => setAdrSettingsOpen(false)} />
      )}
    </div>
  )
}
