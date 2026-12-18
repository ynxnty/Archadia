import {
  createHashHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  type RouterHistory,
} from '@tanstack/react-router'
import { GitHubAuthPage } from '@/pages/github-auth'
import { HomePage } from '@/pages/home'
import { WorkspaceCockpitPage } from '@/pages/workspace-cockpit'

export const routes = {
  home: '/',
  workspaceCockpit: '/workspaces/$workspaceId',
  githubAuth: '/github-auth',
} as const

function RootLayout() {
  return <Outlet />
}

const rootRoute = createRootRoute({
  component: RootLayout,
})

const homeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: routes.home,
  component: HomePage,
})

function WorkspaceRoute() {
  const { workspaceId } = workspaceRoute.useParams()
  return <WorkspaceCockpitPage workspaceId={workspaceId} />
}

const workspaceRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: routes.workspaceCockpit,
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
