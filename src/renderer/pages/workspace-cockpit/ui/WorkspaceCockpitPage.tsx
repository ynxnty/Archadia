import { useQuery } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { useCallback, useEffect, useRef, useState } from 'react'
import { UnauthenticatedIssuePrNotice } from '@/features/manage-github-auth'
import { AdrDirectorySettings } from '@/features/override-adr-directory'
import { usePrImpactOverlayStore } from '@/features/pr-impact-overlay'
import type { WorkbenchMode } from '@/features/switch-workbench-mode'
import { orpc, useWorkspaceWatch } from '@/shared/api'
import { useUIEnv } from '@/shared/config'
import { useArchitectureCanvasStore } from '@/widgets/architecture-canvas'
import { CommandPalette } from '@/widgets/command-palette'
import { SpatialCanvas } from '@/widgets/spatial-canvas'
import { type IdeEntitySelection, SplitPaneIde, useSplitPaneStore } from '@/widgets/split-pane-ide'
import {
  AdrDetailModal,
  type WorkspaceDrawerKind,
  WorkspaceDrawers,
} from '@/widgets/workspace-drawers'
import { WorkspaceHeader } from '@/widgets/workspace-header'

export type WorkspaceEntityKind = 'component' | 'pr' | 'issue' | 'adr'

export interface WorkspaceCockpitTarget {
  kind: WorkspaceEntityKind
  id: string
}

export interface WorkspaceCockpitPageProps {
  workspaceId: string
  target?: WorkspaceCockpitTarget | null | undefined
}

export function WorkspaceCockpitPage({ workspaceId, target = null }: WorkspaceCockpitPageProps) {
  const { isDark } = useUIEnv()
  const navigate = useNavigate()
  const [mode, setMode] = useState<WorkbenchMode>('spatial')
  const [activeDrawer, setActiveDrawer] = useState<WorkspaceDrawerKind | null>(null)
  const [selectedAdrId, setSelectedAdrId] = useState<string | null>(null)
  const [selectedPrNumber, setSelectedPrNumber] = useState<number | null>(null)
  const [selectedIssueNumber, setSelectedIssueNumber] = useState<number | null>(null)
  const [adrSettingsOpen, setAdrSettingsOpen] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const modeRef = useRef(mode)
  modeRef.current = mode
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

  const navigateToTarget = useCallback(
    (kind: WorkspaceEntityKind, id: string) => {
      void navigate({
        to: '/workspaces/$workspaceId',
        params: { workspaceId },
        search: { entity: kind, id },
      })
    },
    [navigate, workspaceId],
  )
  const clearTarget = useCallback(() => {
    void navigate({
      to: '/workspaces/$workspaceId',
      params: { workspaceId },
      search: {},
    })
  }, [navigate, workspaceId])

  const targetKind = target?.kind
  const targetId = target?.id
  useEffect(() => {
    if (!targetKind || !targetId) {
      return
    }
    const currentMode = modeRef.current
    const canvasState = useArchitectureCanvasStore.getState()
    const splitState = useSplitPaneStore.getState()
    if (targetKind === 'component') {
      setActiveDrawer(null)
      setSelectedAdrId(null)
      setSelectedPrNumber(null)
      setSelectedIssueNumber(null)
      canvasState.setDiagramMode('architecture')
      canvasState.focusComponent(targetId)
      if (currentMode === 'ide') {
        splitState.selectComponent(targetId)
      } else {
        setMode('spatial')
      }
      return
    }
    if (targetKind === 'pr') {
      const number = Number(targetId)
      if (!Number.isInteger(number) || number <= 0) {
        return
      }
      setSelectedAdrId(null)
      setSelectedIssueNumber(null)
      if (currentMode === 'ide') {
        setSelectedPrNumber(null)
        splitState.selectPullRequest(number)
        usePrImpactOverlayStore.getState().setOverlayPrNumber(number)
      } else {
        setSelectedPrNumber(number)
      }
      return
    }
    if (targetKind === 'issue') {
      const number = Number(targetId)
      if (!Number.isInteger(number) || number <= 0) {
        return
      }
      setSelectedAdrId(null)
      setSelectedPrNumber(null)
      if (currentMode === 'ide') {
        setSelectedIssueNumber(null)
        splitState.selectIssue(number)
      } else {
        setSelectedIssueNumber(number)
      }
      return
    }
    setSelectedPrNumber(null)
    setSelectedIssueNumber(null)
    if (currentMode === 'ide') {
      setSelectedAdrId(null)
      splitState.selectAdr(targetId)
    } else {
      setSelectedAdrId(targetId)
    }
  }, [targetId, targetKind])

  const openAdr = useCallback(
    (adrId: string) => {
      setActiveDrawer(null)
      navigateToTarget('adr', adrId)
    },
    [navigateToTarget],
  )
  const openPullRequest = useCallback(
    (number: number) => {
      navigateToTarget('pr', String(number))
    },
    [navigateToTarget],
  )
  const openIssue = useCallback(
    (number: number) => {
      navigateToTarget('issue', String(number))
    },
    [navigateToTarget],
  )
  const openComponent = useCallback(
    (componentId: string) => {
      navigateToTarget('component', componentId)
    },
    [navigateToTarget],
  )
  const openEntityFromIde = useCallback(
    (entity: IdeEntitySelection) => {
      navigateToTarget(entity.type, entity.id)
    },
    [navigateToTarget],
  )
  const closeAdrDetail = useCallback(() => {
    setSelectedAdrId(null)
    if (targetKind === 'adr') {
      clearTarget()
    }
  }, [clearTarget, targetKind])
  const closePrDetail = useCallback(() => {
    setSelectedPrNumber(null)
    if (targetKind === 'pr') {
      clearTarget()
    }
  }, [clearTarget, targetKind])
  const closeIssueDetail = useCallback(() => {
    setSelectedIssueNumber(null)
    if (targetKind === 'issue') {
      clearTarget()
    }
  }, [clearTarget, targetKind])
  const openComponentInIde = (componentId: string) => {
    setSelectedAdrId(null)
    useSplitPaneStore.getState().selectComponent(componentId)
    setMode('ide')
    if (target) {
      clearTarget()
    }
  }

  const handleModeChange = useCallback(
    (nextMode: WorkbenchMode) => {
      const canvasState = useArchitectureCanvasStore.getState()
      const splitState = useSplitPaneStore.getState()
      setMode(nextMode)
      if (nextMode === 'ide' && selectedAdrId) {
        splitState.selectAdr(selectedAdrId)
      }
      if (nextMode === 'spatial' && splitState.selectedEntity) {
        const entity = splitState.selectedEntity
        if (entity.type === 'component') {
          canvasState.focusComponent(entity.id)
        }
      }
    },
    [selectedAdrId],
  )

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setPaletteOpen((open) => !open)
        return
      }
      if ((event.metaKey || event.ctrlKey) && event.key === '\\') {
        event.preventDefault()
        setMode((current) => (current === 'spatial' ? 'ide' : 'spatial'))
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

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
        onModeChange={handleModeChange}
        onGoHome={() => {
          void navigate({ to: '/' })
        }}
        onOpenAdrSettings={() => setAdrSettingsOpen(true)}
        onOpenCommandPalette={() => setPaletteOpen(true)}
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
            onOpenAdr={openAdr}
            onOpenInIde={openComponentInIde}
          />
        ) : (
          <SplitPaneIde
            workspaceId={workspaceId}
            branch={branchQuery.data?.branch ?? null}
            onMaximizeToSpatial={() => setMode('spatial')}
            onNavigateEntity={openEntityFromIde}
          />
        )}

        {mode === 'spatial' && (
          <WorkspaceDrawers
            workspaceId={workspaceId}
            active={activeDrawer}
            onActiveChange={setActiveDrawer}
            onOpenAdr={openAdr}
            onOpenPullRequest={openPullRequest}
            onOpenIssue={openIssue}
            onOpenComponent={openComponent}
            selectedPrNumber={selectedPrNumber}
            onSelectedPrNumberChange={(number) => {
              if (number === null) {
                closePrDetail()
              } else {
                setSelectedPrNumber(number)
              }
            }}
            selectedIssueNumber={selectedIssueNumber}
            onSelectedIssueNumberChange={(number) => {
              if (number === null) {
                closeIssueDetail()
              } else {
                setSelectedIssueNumber(number)
              }
            }}
            onNavigateAdr={openAdr}
            onNavigateComponent={openComponent}
            onNavigatePullRequest={openPullRequest}
            onNavigateIssue={openIssue}
          />
        )}
      </div>

      <AdrDetailModal
        workspaceId={workspaceId}
        adrId={selectedAdrId}
        onNavigateToComponent={openComponent}
        onOpenPullRequest={openPullRequest}
        onClose={closeAdrDetail}
      />

      {paletteOpen && (
        <CommandPalette
          workspaceId={workspaceId}
          mode={mode}
          onModeChange={handleModeChange}
          onGoHome={() => {
            setPaletteOpen(false)
            void navigate({ to: '/' })
          }}
          onNavigateTarget={navigateToTarget}
          onClose={() => setPaletteOpen(false)}
        />
      )}

      {adrSettingsOpen && (
        <AdrDirectorySettings workspaceId={workspaceId} onClose={() => setAdrSettingsOpen(false)} />
      )}
    </div>
  )
}
