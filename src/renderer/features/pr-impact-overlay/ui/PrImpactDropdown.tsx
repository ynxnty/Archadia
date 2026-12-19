import type { GithubPullRequest } from '@shared-contracts/domain'
import { Check, ChevronDown, GitPullRequest } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useUIEnv } from '@/shared/config'
import { usePrImpactOverlayStore } from '../model/pr-impact-overlay-store'

export interface PrImpactDropdownProps {
  pullRequests: readonly GithubPullRequest[]
}

export function PrImpactDropdown({ pullRequests }: PrImpactDropdownProps) {
  const { isDark, motionEnabled } = useUIEnv()
  const overlayPrNumber = usePrImpactOverlayStore((state) => state.overlayPrNumber)
  const setOverlayPrNumber = usePrImpactOverlayStore((state) => state.setOverlayPrNumber)
  const clearOverlay = usePrImpactOverlayStore((state) => state.clearOverlay)
  const [isOpen, setIsOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    clearOverlay()
    setIsOpen(false)
  }, [clearOverlay])

  useEffect(() => {
    if (!isOpen) {
      return
    }
    const handleMouseDown = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleMouseDown)
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleMouseDown)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  const activePr =
    overlayPrNumber === null
      ? null
      : (pullRequests.find((pullRequest) => pullRequest.number === overlayPrNumber) ?? null)
  const label =
    overlayPrNumber === null
      ? 'Impact: None'
      : activePr
        ? `PR #${activePr.number}: ${activePr.title}`
        : `PR #${overlayPrNumber}`

  return (
    <div ref={menuRef} className="relative flex items-center" data-testid="pr-impact-dropdown">
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        data-testid="pr-impact-dropdown-trigger"
        title={label}
        className={`h-8 pl-2.5 pr-2.5 rounded-lg border text-[10.5px] font-semibold inline-flex items-center gap-2 max-w-[224px] ${
          motionEnabled ? 'transition-colors duration-200' : ''
        } cursor-pointer ${
          overlayPrNumber !== null
            ? isDark
              ? 'bg-[#191308] hover:bg-[#221A0B] border-amber-500/30 text-amber-200'
              : 'bg-amber-50/90 hover:bg-amber-50 border-amber-200/90 text-amber-900'
            : isDark
              ? 'bg-[#0A0F17] hover:bg-[#111926] border-white/[0.08] text-[#8FAAB8]'
              : 'bg-white/90 hover:bg-slate-50 border-slate-200/90 text-slate-600'
        }`}
      >
        <GitPullRequest
          className={`w-3.5 h-3.5 shrink-0 ${
            overlayPrNumber !== null
              ? isDark
                ? 'text-amber-400'
                : 'text-amber-600'
              : isDark
                ? 'text-[#688491]'
                : 'text-slate-400'
          }`}
        />
        <span className="truncate">{label}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 shrink-0 ${
            motionEnabled ? 'transition-transform duration-200' : ''
          } ${isOpen ? 'rotate-180' : ''} ${
            overlayPrNumber !== null
              ? isDark
                ? 'text-amber-400/80'
                : 'text-amber-700/70'
              : isDark
                ? 'text-[#688491]'
                : 'text-slate-400'
          }`}
        />
      </button>

      {isOpen && (
        <div
          role="menu"
          aria-label="PR Impact Overlay"
          data-testid="pr-impact-dropdown-menu"
          className={`absolute right-0 top-full mt-1.5 w-80 max-h-96 overflow-y-auto rounded-xl border shadow-2xl z-50 ${
            motionEnabled ? 'animate-pop-in' : ''
          } ${
            isDark
              ? 'bg-[#080C12] border-white/[0.10] text-[#F0F9FC]'
              : 'bg-white border-slate-200 text-slate-900'
          }`}
        >
          <div className="p-1.5 space-y-0.5">
            <button
              type="button"
              role="menuitemradio"
              aria-checked={overlayPrNumber === null}
              data-testid="pr-impact-option-none"
              onClick={() => {
                setOverlayPrNumber(null)
                setIsOpen(false)
              }}
              className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                overlayPrNumber === null
                  ? isDark
                    ? 'bg-[#2B8B84]/20 text-[#BBE9F4]'
                    : 'bg-[#BBE9F4]/35 text-[#243D78]'
                  : isDark
                    ? 'text-[#9AB6C4] hover:bg-white/[0.05] hover:text-[#F0F9FC]'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <span>Impact: None (Baseline)</span>
              {overlayPrNumber === null && (
                <Check className="w-3.5 h-3.5 text-[#2B8B84] shrink-0" />
              )}
            </button>

            <div className={`my-1 h-px ${isDark ? 'bg-white/[0.06]' : 'bg-slate-100'}`} />

            {pullRequests.length === 0 && (
              <div className="px-2.5 py-2 text-[10.5px] text-slate-400">
                No pull requests cached. Use Refresh in the PRs drawer to sync from GitHub.
              </div>
            )}

            {pullRequests.map((pullRequest) => {
              const selected = overlayPrNumber === pullRequest.number
              return (
                <button
                  key={pullRequest.number}
                  type="button"
                  role="menuitemradio"
                  aria-checked={selected}
                  data-testid={`pr-impact-option-${pullRequest.number}`}
                  onClick={() => {
                    setOverlayPrNumber(pullRequest.number)
                    setIsOpen(false)
                  }}
                  className={`w-full flex items-start justify-between gap-2 px-2.5 py-2 rounded-lg text-left transition-colors cursor-pointer ${
                    selected
                      ? isDark
                        ? 'bg-amber-500/15 text-amber-200'
                        : 'bg-amber-50 text-amber-900'
                      : isDark
                        ? 'text-[#D6EEF5] hover:bg-white/[0.05]'
                        : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold truncate tabular-nums">
                      PR #{pullRequest.number}: {pullRequest.title}
                    </div>
                    <div
                      className={`text-[9.5px] mt-0.5 truncate tabular-nums ${
                        isDark ? 'text-[#7D9CA8]' : 'text-slate-500'
                      }`}
                    >
                      {pullRequest.headRef} ·{' '}
                      <span className="text-emerald-500">+{pullRequest.additions}</span>{' '}
                      <span className="text-rose-400">-{pullRequest.deletions}</span>
                    </div>
                  </div>
                  {selected && <Check className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
