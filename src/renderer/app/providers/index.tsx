import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { type ReactNode, useState } from 'react'
import { UIEnvProvider } from '@/shared/config'
import { appearanceStorage } from './appearance-storage'

export interface AppProvidersProps {
  children: ReactNode
}

export function AppProviders({ children }: AppProvidersProps) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
          },
        },
      }),
  )

  return (
    <QueryClientProvider client={queryClient}>
      <UIEnvProvider storage={appearanceStorage}>{children}</UIEnvProvider>
    </QueryClientProvider>
  )
}
