import type { WatchEventKind, WorkspaceWatchEvent } from '@shared-contracts/domain'
import { type QueryClient, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { orpc, rpcClient } from './index'

function queryKeyStartsWith(queryKey: readonly unknown[], prefix: string): boolean {
  const path = queryKey[0]
  return Array.isArray(path) && path[0] === prefix
}

export function invalidateQueriesForWorkspaceEvent(
  queryClient: QueryClient,
  workspaceId: string,
  kind: WatchEventKind,
): Promise<void>[] {
  switch (kind) {
    case 'branch':
      return [
        queryClient.invalidateQueries({
          queryKey: orpc.workspace.currentBranch.queryKey({ input: { id: workspaceId } }),
        }),
      ]
    case 'ael':
      return [
        queryClient.invalidateQueries({
          queryKey: orpc.ael.spec.queryKey({ input: { id: workspaceId } }),
        }),
        queryClient.invalidateQueries({
          queryKey: orpc.ael.status.queryKey({ input: { id: workspaceId } }),
        }),
        queryClient.invalidateQueries({
          queryKey: orpc.graph.layout.queryKey({
            input: { id: workspaceId, mode: 'architecture' },
          }),
        }),
      ]
    case 'adr':
      return [
        queryClient.invalidateQueries({
          predicate: (query) => queryKeyStartsWith(query.queryKey, 'adr'),
        }),
      ]
  }
}

export interface UseWorkspaceWatchResult {
  connected: boolean
}

export function useWorkspaceWatch(workspaceId: string): UseWorkspaceWatchResult {
  const queryClient = useQueryClient()
  const [connected, setConnected] = useState(false)

  useEffect(() => {
    let active = true
    const controller = new AbortController()
    let iterator: AsyncIterableIterator<WorkspaceWatchEvent> | undefined

    setConnected(false)

    const run = async () => {
      try {
        const stream = await rpcClient.workspace.watch(
          { id: workspaceId },
          { signal: controller.signal },
        )
        if (!active) {
          await stream.return?.()
          return
        }
        iterator = stream
        setConnected(true)
        for await (const event of stream) {
          if (!active) {
            break
          }
          if (event.workspaceId === workspaceId) {
            void Promise.all(
              invalidateQueriesForWorkspaceEvent(queryClient, workspaceId, event.kind),
            )
          }
        }
      } catch {
        // Watch streams end when switching workspaces or closing the window.
      } finally {
        if (active) {
          setConnected(false)
        }
      }
    }

    void run()

    return () => {
      active = false
      setConnected(false)
      controller.abort()
      const current = iterator
      iterator = undefined
      if (current?.return) {
        void Promise.resolve(current.return()).catch(() => {})
      }
    }
  }, [queryClient, workspaceId])

  return { connected }
}
