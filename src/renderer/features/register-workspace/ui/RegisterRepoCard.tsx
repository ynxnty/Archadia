import type { RegisterWorkspaceResult, Workspace } from '@shared-contracts/domain'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { FolderOpen, Plus, X } from 'lucide-react'
import { type FormEvent, useEffect, useRef, useState } from 'react'
import { getWorkspaceDisplayName } from '@/entities/workspace'
import { orpc, rpcClient } from '@/shared/api'
import { useUIEnv } from '@/shared/config'

export interface RegisterRepoCardProps {
  onRegistered?: ((result: RegisterWorkspaceResult) => void) | undefined
  onOpenWorkspace?: ((workspace: Workspace) => void) | undefined
  onCancel?: (() => void) | undefined
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function describeRegisterError(error: unknown): string {
  if (isRecord(error) && error.code === 'NOT_A_GIT_REPOSITORY') {
    const reason = isRecord(error.data) ? error.data.reason : undefined
    switch (reason) {
      case 'path-not-found':
        return 'Registration failed: path not found'
      case 'not-a-directory':
        return 'Registration failed: path is not a directory'
      case 'not-a-git-repository':
        return 'Registration failed: not a Git repository'
      case 'git-unavailable':
        return 'Registration failed: git is not available'
      default:
        return 'Registration failed: not a Git repository'
    }
  }

  return 'Registration failed: could not register this folder'
}

export function RegisterRepoCard({
  onRegistered,
  onOpenWorkspace,
  onCancel,
}: RegisterRepoCardProps) {
  const { isDark, triggerToast } = useUIEnv()
  const queryClient = useQueryClient()
  const [path, setPath] = useState('')
  const [browsing, setBrowsing] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  const registerMutation = useMutation({
    mutationFn: (inputPath: string) => rpcClient.workspace.register({ path: inputPath }),
    onSuccess: (result) => {
      void queryClient.invalidateQueries({ queryKey: orpc.workspace.list.queryOptions().queryKey })
      const displayName = getWorkspaceDisplayName(result.workspace)

      if (result.alreadyRegistered) {
        triggerToast(`Already registered: ${displayName}`, { tone: 'info' })
        onRegistered?.(result)
        onOpenWorkspace?.(result.workspace)
        return
      }

      if (result.normalized) {
        triggerToast(`Registered ${displayName} · normalized to repository root`)
      } else {
        triggerToast(`Registered ${displayName}`)
      }

      setPath('')
      onRegistered?.(result)
    },
    onError: (error) => {
      triggerToast(describeRegisterError(error), { tone: 'error' })
    },
  })

  const handleBrowse = async () => {
    setBrowsing(true)
    try {
      const result = await rpcClient.dialog.pickFolder({})
      if (result.path) {
        setPath(result.path)
      }
    } catch {
      triggerToast('Could not open the folder picker', { tone: 'error' })
    } finally {
      setBrowsing(false)
    }
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const trimmedPath = path.trim()
    if (!trimmedPath || registerMutation.isPending) {
      return
    }
    registerMutation.mutate(trimmedPath)
  }

  const inputClass = isDark
    ? 'bg-[#030508] border-white/[0.08] text-[#F0F9FC] placeholder:text-[#5B7785] focus:border-[#2B8B84]'
    : 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400 focus:border-[#2B8B84]'
  const secondaryButtonClass = isDark
    ? 'bg-[#0C121B] hover:bg-[#142030] border-white/[0.08] text-[#8FAAB8]'
    : 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-600'

  return (
    <form
      aria-labelledby="register-repo-title"
      onSubmit={handleSubmit}
      className={`w-full max-w-md rounded-2xl border p-5 shadow-2xl space-y-4 animate-pop-in ${
        isDark
          ? 'bg-[#080C12] border-white/[0.10] text-[#F0F9FC]'
          : 'bg-white border-slate-200 text-slate-900'
      }`}
    >
      <div className="flex items-center justify-between">
        <h2
          id="register-repo-title"
          className="text-[13px] font-bold inline-flex items-center gap-2"
        >
          <Plus className="w-4 h-4 text-[#2B8B84]" />
          Register Local Git Clone
        </h2>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close"
            className="text-slate-400 hover:text-slate-600 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
      <p className={`text-[11px] leading-relaxed ${isDark ? 'text-[#8FAAB8]' : 'text-slate-500'}`}>
        Point Archadia to a cloned repository on disk. Native watcher will automatically index{' '}
        <span className="font-semibold text-[#2B8B84]">.ael/</span> and{' '}
        <span className="font-semibold text-[#2B8B84]">docs/adr/</span>.
      </p>
      <div>
        <label htmlFor="register-repo-path" className="sr-only">
          Repository path
        </label>
        <div className="flex gap-2">
          <input
            ref={inputRef}
            id="register-repo-path"
            name="path"
            type="text"
            value={path}
            onChange={(event) => setPath(event.target.value)}
            placeholder="~/dev/org/repository"
            className={`flex-1 min-w-0 h-9 px-3 rounded-xl border text-[11.5px] focus:outline-none ${inputClass}`}
          />
          <button
            type="button"
            onClick={() => {
              void handleBrowse()
            }}
            disabled={browsing}
            className={`px-3 h-9 rounded-xl border text-[11px] font-semibold cursor-pointer inline-flex items-center gap-1.5 shrink-0 disabled:opacity-60 disabled:cursor-default ${secondaryButtonClass}`}
          >
            <FolderOpen className="w-3.5 h-3.5 text-[#2B8B84]" />
            Browse
          </button>
        </div>
      </div>
      <div className="flex items-center justify-end gap-2">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className={`px-3 py-1.5 rounded-xl border text-[11px] font-semibold cursor-pointer ${secondaryButtonClass}`}
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={!path.trim() || registerMutation.isPending}
          className="px-3.5 py-1.5 rounded-xl text-[#F0F9FC] text-[11px] font-semibold cursor-pointer hover:brightness-110 disabled:opacity-60 disabled:cursor-default"
          style={{ background: 'linear-gradient(135deg, #2B8B84 0%, #243D78 100%)' }}
        >
          {registerMutation.isPending ? 'Adding…' : 'Add Workspace'}
        </button>
      </div>
    </form>
  )
}
