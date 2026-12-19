import {
  createHashHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  type RouterHistory,
  useNavigate,
} from '@tanstack/react-router'
import { useCallback } from 'react'
import { GitHubAuthPage } from '@/pages/github-auth'
import { HomePage } from '@/pages/home'
import { WorkspaceCockpitPage } from '@/pages/workspace-cockpit'

export const routes = {
  home: '/',
  workspaceCockpit: '/workspaces/$workspaceId',
  githubAuth: '/github-auth',
} as const

export const WORKSPACE_ENTITY_KINDS = ['component', 'pr', 'issue', 'adr'] as const
export type WorkspaceEntityKind = (typeof WORKSPACE_ENTITY_KINDS)[number]

export interface WorkspaceRouteSearch {
  entity?: WorkspaceEntityKind | undefined
  id?: string | undefined
}

function parseWorkspaceSearch(search: Record<string, unknown>): WorkspaceRouteSearch {
  const entity = search.entity
  const id = search.id
  if (
    typeof entity === 'string' &&
    (WORKSPACE_ENTITY_KINDS as readonly string[]).includes(entity) &&
    typeof id === 'string' &&
    id.length > 0
  ) {
    return { entity: entity as WorkspaceEntityKind, id }
  }
  return {}
}

function RootLayout() {
  return <Outlet />
}

const rootRoute = createRootRoute({
  component: RootLayout,
})

function HomeRoute() {
  const navigate = useNavigate()
  const openWorkspace = useCallback(
    (workspace: { id: string }) => {
      void navigate({
        to: routes.workspaceCockpit,
        params: { workspaceId: workspace.id },
      })
    },
    [navigate],
  )
  const openAuth = useCallback(() => {
    void navigate({ to: routes.githubAuth })
  }, [navigate])

  return <HomePage onOpenWorkspace={openWorkspace} onOpenAuth={openAuth} />
}

const homeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: routes.home,
  component: HomeRoute,
})

function WorkspaceRoute() {
  const { workspaceId } = workspaceRoute.useParams()
  const search = workspaceRoute.useSearch()
  const target =
    search.entity !== undefined && search.id !== undefined
      ? { kind: search.entity, id: search.id }
      : null
  return <WorkspaceCockpitPage workspaceId={workspaceId} target={target} />
}

const workspaceRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: routes.workspaceCockpit,
  validateSearch: parseWorkspaceSearch,
  component: WorkspaceRoute,
})

const githubAuthRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: routes.githubAuth,
  component: GitHubAuthPage,
})

const routeTree = rootRoute.addChildren([homeRoute, workspaceRoute, githubAuthRoute])

export interface CreateAppRouterOptions {
  history?: RouterHistory
}

export function createAppRouter(options: CreateAppRouterOptions = {}) {
  return createRouter({
    routeTree,
    history: options.history ?? createHashHistory(),
  })
}

export const router = createAppRouter()

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
