import { useQuery } from '@tanstack/react-query'
import { RouterProvider } from '@tanstack/react-router'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { orpc } from '@/shared/api'
import { AppProviders } from './providers'
import { router } from './router'
import './styles/tokens.css'

function AppShell() {
  const versionQuery = useQuery(orpc.app.version.queryOptions())

  return (
    <main data-app-version={versionQuery.data ?? 'unknown'} className="min-h-full">
      <RouterProvider router={router} />
    </main>
  )
}

const container = document.getElementById('root')

if (!container) {
  throw new Error('Root element #root was not found')
}

createRoot(container).render(
  <StrictMode>
    <AppProviders>
      <AppShell />
    </AppProviders>
  </StrictMode>,
)
