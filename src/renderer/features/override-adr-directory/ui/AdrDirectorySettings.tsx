import { ADR_DIRECTORY_CANDIDATES } from '@shared-contracts/domain'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { FolderOpen, Save, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { orpc, rpcClient } from '@/shared/api'
import { useUIEnv } from '@/shared/config'

export interface AdrDirectorySettingsProps {
  workspaceId: string
  onClose: () => void
}

export function AdrDirectorySettings({ workspaceId, onClose }: AdrDirectorySettingsProps) {
  const { isDark, triggerToast } = useUIEnv()
  const queryClient = useQueryClient()
  const directoryQuery = useQuery(orpc.adr.directory.queryOptions({ input: { id: workspaceId } }))
  const [input, setInput] = useState('')

  useEffect(() => {
    if (directoryQuery.data) {
      setInput(directoryQuery.data.configuredDirectory ?? '')
    }
  }, [directoryQuery.data])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const invalidateAdrQueries = () => {
    void queryClient.invalidateQueries({
      predicate: (query) => {
        const path = query.queryKey[0]
        return Array.isArray(path) && path[0] === 'adr'
      },
    })
  }

  const setDirectoryMutation = useMutation({
    mutationFn: (directory: string | null) =>
      rpcClient.adr.setDirectory({ id: workspaceId, directory }),
    onSuccess: (result) => {
      queryClient.setQueryData(
        orpc.adr.directory.queryOptions({ input: { id: workspaceId } }).queryKey,
        result,
      )
      setInput(result.configuredDirectory ?? '')
      invalidateAdrQueries()
      triggerToast(
        result.configuredDirectory
          ? `ADR directory override saved: ${result.configuredDirectory}/`
          : `ADR directory reset to auto-detected${
              result.detectedDirectory ? ` (${result.detectedDirectory}/)` : ''
            }`,
      )
    },
    onError: () => {
      triggerToast('Failed to update ADR directory', { tone: 'error' })
    },
  })

  const info = directoryQuery.data
  const effectiveDirectory = info?.directory ?? null
  const detectedDirectory = info?.detectedDirectory ?? null
  const configuredDirectory = info?.configuredDirectory ?? null
  const busy = setDirectoryMutation.isPending

  const textMain = isDark ? 'text-[#F0F9FC]' : 'text-slate-900'
  const textSub = isDark ? 'text-[#8FAAB8]' : 'text-slate-500'
  const cardClass = isDark ? 'bg-[#090D14] border-white/[0.07]' : 'bg-white border-slate-200/90'
  const subCardClass = isDark
    ? 'bg-[#0B1018] border-white/[0.06]'
    : 'bg-slate-50/80 border-slate-200/80'
  const inputClass = isDark
    ? 'bg-[#030508] border-white/[0.08] text-[#F0F9FC] placeholder:text-[#5B7785] focus:border-[#2B8B84]'
    : 'bg-white border-slate-200 text-slate-900 placeholder:text-slate-400 focus:border-[#2B8B84]'

  return (
    <div
      className={`fixed inset-0 z-50 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 ${
        isDark ? 'bg-black/75' : 'bg-slate-900/45'
      }`}
    >
      <button
        type="button"
        aria-label="Close ADR directory settings backdrop"
        onClick={onClose}
        className="absolute inset-0 cursor-default"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="ADR Directory Settings"
        className={`relative w-full max-w-2xl max-h-[86vh] rounded-2xl border shadow-2xl flex flex-col overflow-hidden ${
          isDark
            ? 'bg-[#080C12] border-white/[0.10] text-[#F0F9FC]'
            : 'bg-white border-slate-200 text-slate-900'
        }`}
      >
        <div
          className={`px-5 py-4 border-b flex items-center justify-between gap-3 shrink-0 ${
            isDark ? 'bg-[#0B1018] border-white/[0.06]' : 'bg-slate-50 border-slate-200'
          }`}
        >
          <h2 className={`text-[13px] font-bold ${textMain}`}>ADR Directory Settings</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close ADR Directory Settings"
            className={`p-1.5 rounded-lg border cursor-pointer ${
              isDark
                ? 'bg-[#1E293B] hover:bg-[#334155] border-white/10 text-slate-300'
                : 'bg-white hover:bg-slate-100 border-slate-200 text-slate-600'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className={`flex-1 overflow-y-auto p-5 space-y-4 ${isDark ? 'bg-[#030508]' : ''}`}>
          {directoryQuery.isPending && (
            <div className="py-6 text-center text-[11px] text-slate-400">
              Loading ADR directory…
            </div>
          )}
          {directoryQuery.isError && (
            <div role="status" className="py-6 text-center text-[11px] text-rose-500">
              Failed to load ADR directory settings.
            </div>
          )}
          {info && (
            <>
              <div className={`rounded-2xl border p-4 space-y-3 ${cardClass}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-[9.5px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                      Effective directory
                    </div>
                    <div
                      data-testid="effective-adr-directory"
                      className={`mt-1 inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg border font-mono text-[11px] ${
                        isDark
                          ? 'bg-[#05080D] border-white/[0.07] text-[#BBE9F4]'
                          : 'bg-slate-50 border-slate-200 text-[#243D78]'
                      }`}
                    >
                      <FolderOpen className="w-3.5 h-3.5 text-[#2B8B84]" />
                      {effectiveDirectory ? `${effectiveDirectory}/` : 'Not detected'}
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full border text-[9.5px] font-semibold ${
                      configuredDirectory
                        ? isDark
                          ? 'bg-amber-500/15 border-amber-400/30 text-amber-300'
                          : 'bg-amber-50 border-amber-200 text-amber-800'
                        : isDark
                          ? 'bg-emerald-500/15 border-emerald-400/30 text-emerald-300'
                          : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                    }`}
                  >
                    {configuredDirectory ? 'Custom override (local DB)' : 'Auto-detected'}
                  </span>
                </div>

                <div>
                  <div className="text-[9.5px] font-semibold uppercase tracking-[0.08em] text-slate-400 mb-1.5">
                    Auto-detection order (first existing directory wins)
                  </div>
                  <div className="space-y-1">
                    {ADR_DIRECTORY_CANDIDATES.map((directory, index) => {
                      const detected = directory === detectedDirectory
                      const active = directory === effectiveDirectory
                      return (
                        <button
                          key={directory}
                          type="button"
                          onClick={() => setInput(directory)}
                          className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border text-left text-[10.5px] font-mono cursor-pointer ${
                            active
                              ? isDark
                                ? 'bg-[#0E1824] border-[#2B8B84]/60 text-[#BBE9F4]'
                                : 'bg-[#BBE9F4]/30 border-[#2B8B84]/50 text-[#243D78]'
                              : isDark
                                ? 'bg-[#0B1018] border-white/[0.05] text-slate-300 hover:border-white/[0.12]'
                                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          <span className="truncate">
                            {index + 1}. {directory}/
                          </span>
                          <span
                            className={`text-[9px] font-sans font-semibold shrink-0 ${textSub}`}
                          >
                            {detected ? 'auto-detected' : active ? 'override' : 'fallback'}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>

              <div className={`rounded-2xl border p-4 space-y-3 ${cardClass}`}>
                <div>
                  <label
                    htmlFor="adr-directory-override"
                    className={`block text-[10.5px] font-semibold ${textMain}`}
                  >
                    Override directory (relative to Workspace root)
                  </label>
                  <p className={`text-[10px] mt-0.5 ${textSub}`}>
                    Empty resets to auto-detection. Saved only in local SQLite; the repository is
                    never modified.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    id="adr-directory-override"
                    type="text"
                    value={input}
                    onChange={(event) => setInput(event.target.value)}
                    placeholder={detectedDirectory ?? 'docs/adr'}
                    spellCheck={false}
                    className={`flex-1 min-w-[220px] h-9 px-3 rounded-xl border font-mono text-[11px] focus:outline-none ${inputClass}`}
                  />
                  <button
                    type="button"
                    disabled={busy || input.trim().length === 0}
                    onClick={() => {
                      const value = input.trim()
                      if (!value) {
                        return
                      }
                      setDirectoryMutation.mutate(value)
                    }}
                    className="h-9 px-3 rounded-xl bg-gradient-to-r from-[#2B8B84] to-[#243D78] text-[#E8F6FA] text-[10.5px] font-semibold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1.5"
                  >
                    <Save className="w-3.5 h-3.5" />
                    Save override
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setDirectoryMutation.mutate(null)}
                    className={`h-9 px-3 rounded-xl border text-[10.5px] font-semibold cursor-pointer disabled:opacity-40 ${
                      isDark
                        ? 'bg-[#0A0F17] hover:bg-white/[0.05] border-white/[0.08] text-slate-300'
                        : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-600'
                    }`}
                  >
                    Use auto
                  </button>
                </div>
                <div
                  className={`rounded-xl border px-3 py-2.5 text-[10px] ${subCardClass} ${textSub}`}
                >
                  Only direct <code>.md</code> files whose names start with <code>NNNN-</code> are
                  treated as ADRs.
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
