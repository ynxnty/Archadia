import type { QueryClient } from '@tanstack/react-query'
import { describe, expect, it, vi } from 'vitest'

const { branchKey, aelKey, aelStatusKey, graphLayoutKey } = vi.hoisted(() => ({
  branchKey: vi.fn((input: { id: string }) => ['orpc', 'workspace', 'currentBranch', input.id]),
  aelKey: vi.fn((input: { id: string }) => ['orpc', 'ael', 'spec', input.id]),
  aelStatusKey: vi.fn((input: { id: string }) => ['orpc', 'ael', 'status', input.id]),
  graphLayoutKey: vi.fn((input: { id: string; mode: string }) => [
    'orpc',
    'graph',
    'layout',
    input.id,
    input.mode,
  ]),
}))

vi.mock('./index', () => ({
  rpcClient: { workspace: { watch: vi.fn() } },
  orpc: {
    workspace: {
      currentBranch: {
        queryKey: ({ input }: { input: { id: string } }) => branchKey(input),
      },
    },
    ael: {
      spec: {
        queryKey: ({ input }: { input: { id: string } }) => aelKey(input),
      },
      status: {
        queryKey: ({ input }: { input: { id: string } }) => aelStatusKey(input),
      },
    },
    graph: {
      layout: {
        queryKey: ({ input }: { input: { id: string; mode: string } }) => graphLayoutKey(input),
      },
    },
  },
}))

import { invalidateQueriesForWorkspaceEvent } from './workspace-watch'

function createQueryClient() {
  return {
    invalidateQueries: vi.fn(() => Promise.resolve()),
  } as unknown as QueryClient & { invalidateQueries: ReturnType<typeof vi.fn> }
}

describe('workspace watch query invalidation', () => {
  it('invalidates the current branch query on branch events', () => {
    const queryClient = createQueryClient()
    invalidateQueriesForWorkspaceEvent(queryClient, 'ws-1', 'branch')

    expect(queryClient.invalidateQueries).toHaveBeenCalledWith({
      queryKey: ['orpc', 'workspace', 'currentBranch', 'ws-1'],
    })
  })

  it('invalidates the AEL spec and status queries on ael events', () => {
    const queryClient = createQueryClient()
    invalidateQueriesForWorkspaceEvent(queryClient, 'ws-1', 'ael')

    expect(queryClient.invalidateQueries).toHaveBeenCalledWith({
      queryKey: ['orpc', 'ael', 'spec', 'ws-1'],
    })
    expect(queryClient.invalidateQueries).toHaveBeenCalledWith({
      queryKey: ['orpc', 'ael', 'status', 'ws-1'],
    })
    expect(queryClient.invalidateQueries).toHaveBeenCalledWith({
      queryKey: ['orpc', 'graph', 'layout', 'ws-1', 'architecture'],
    })
  })

  it('invalidates ADR queries through a key prefix predicate', () => {
    const queryClient = createQueryClient()
    invalidateQueriesForWorkspaceEvent(queryClient, 'ws-1', 'adr')

    const options = queryClient.invalidateQueries.mock.calls[0]?.[0] as {
      predicate?: (query: { queryKey: readonly unknown[] }) => boolean
    }
    expect(options.predicate).toBeTypeOf('function')
    expect(options.predicate?.({ queryKey: [['adr', 'list'], { input: { id: 'ws-1' } }] })).toBe(
      true,
    )
    expect(options.predicate?.({ queryKey: [['ael', 'spec'], { input: { id: 'ws-1' } }] })).toBe(
      false,
    )
  })
})
