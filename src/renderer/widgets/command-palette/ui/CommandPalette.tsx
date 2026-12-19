import { useQuery } from '@tanstack/react-query'
import { Search, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { usePrImpactOverlayStore } from '@/features/pr-impact-overlay'
import { orpc } from '@/shared/api'
import { useUIEnv } from '@/shared/config'

export type CommandPaletteEntityKind = 'component' | 'pr' | 'issue' | 'adr'

export interface CommandPaletteProps {
  workspaceId: string
  mode: 'spatial' | 'ide'
  onModeChange: (mode: 'spatial' | 'ide') => void
  onGoHome: () => void
  onNavigateTarget: (kind: CommandPaletteEntityKind, id: string) => void
  onClose: () => void
}

interface PaletteItem {
  key: string
  type: string
  title: string
  subtitle: string
  searchText: string
  action: () => void
}

function normalize(value: string): string {
  return value.toLowerCase()
}

export function CommandPalette({
  workspaceId,
  mode,
  onModeChange,
  onGoHome,
  onNavigateTarget,
  onClose,
}: CommandPaletteProps) {
  const { isDark, toggleTheme, triggerToast } = useUIEnv()
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement | null>(null)
  const listRef = useRef<HTMLDivElement | null>(null)
  const overlayPrNumber = usePrImpactOverlayStore((state) => state.overlayPrNumber)
  const setOverlayPrNumber = usePrImpactOverlayStore((state) => state.setOverlayPrNumber)
  const githubQuery = useQuery(orpc.github.list.queryOptions({ input: { id: workspaceId } }))
  const trimmedQuery = query.trim()
  const searchQuery = useQuery({
    ...orpc.search.query.queryOptions({
      input: { id: workspaceId, query: trimmedQuery, limit: 20 },
    }),
    enabled: trimmedQuery.length > 0,
  })
  const pullRequests = useMemo(() => githubQuery.data?.pullRequests ?? [], [githubQuery.data])

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  const commands = useMemo<PaletteItem[]>(() => {
    const list: PaletteItem[] = [
      {
        key: 'command:home',
        type: 'NAV',
        title: 'Return to Home Screen',
        subtitle: 'Back to workspace launcher & hero',
        searchText: 'return home screen launcher nav',
        action: onGoHome,
      },
      {
        key: 'command:theme',
        type: 'THEME',
        title: isDark ? 'Switch -> Light Mode' : 'Switch -> Dark Mode',
        subtitle: 'Shortcut: ⌘⇧L',
        searchText: 'switch theme light dark mode',
        action: toggleTheme,
      },
      {
        key: 'command:mode',
        type: 'MODE',
        title: mode === 'spatial' ? 'Switch -> Split-Pane IDE' : 'Switch -> Spatial Canvas',
        subtitle: 'Shortcut: ⌘\\',
        searchText: 'switch view mode spatial canvas split pane ide',
        action: () => onModeChange(mode === 'spatial' ? 'ide' : 'spatial'),
      },
    ]
    if (overlayPrNumber !== null) {
      list.push({
        key: 'command:overlay-clear',
        type: 'OVERLAY',
        title: 'Clear PR Impact Overlay',
        subtitle: `Stop highlighting PR #${overlayPrNumber}`,
        searchText: `clear impact overlay pr ${overlayPrNumber} none baseline`,
        action: () => {
          setOverlayPrNumber(null)
          triggerToast('PR impact overlay cleared')
        },
      })
    }
    for (const pullRequest of pullRequests) {
      list.push({
        key: `command:overlay-pr-${pullRequest.number}`,
        type: 'PR',
        title: `PR Impact Overlay: PR #${pullRequest.number} ${pullRequest.title}`,
        subtitle: `${pullRequest.headRef} · +${pullRequest.additions} -${pullRequest.deletions}`,
        searchText: `pr impact overlay ${pullRequest.number} ${pullRequest.title} ${pullRequest.headRef}`,
        action: () => {
          setOverlayPrNumber(pullRequest.number)
          triggerToast(`PR #${pullRequest.number} impact overlay active`)
        },
      })
    }
    return list
  }, [
    isDark,
    mode,
    onGoHome,
    onModeChange,
    overlayPrNumber,
    pullRequests,
    setOverlayPrNumber,
    toggleTheme,
    triggerToast,
  ])

  const searchResults = searchQuery.data?.results ?? []

  const items = useMemo<PaletteItem[]>(() => {
    const normalized = normalize(trimmedQuery)
    const filteredCommands = normalized
      ? commands.filter((command) =>
          [command.title, command.subtitle, command.type, command.searchText].some((value) =>
            normalize(value).includes(normalized),
          ),
        )
      : commands
    const resultItems: PaletteItem[] = normalized
      ? searchResults.map((result) => {
          const kind: CommandPaletteEntityKind =
            result.kind === 'pull_request'
              ? 'pr'
              : result.kind === 'component'
                ? 'component'
                : result.kind === 'issue'
                  ? 'issue'
                  : 'adr'
          const prefix =
            result.kind === 'pull_request'
              ? `#${result.number ?? result.id} `
              : result.kind === 'issue'
                ? `#${result.number ?? result.id} `
                : result.kind === 'adr'
                  ? `${result.id} :: `
                  : ''
          return {
            key: `search:${result.kind}:${result.id}`,
            type:
              result.kind === 'pull_request'
                ? 'PR'
                : result.kind === 'component'
                  ? 'NODE'
                  : result.kind === 'issue'
                    ? 'ISSUE'
                    : 'ADR',
            title: `${prefix}${result.title}`,
            subtitle: result.subtitle ?? result.id,
            searchText: result.title,
            action: () => onNavigateTarget(kind, result.id),
          }
        })
      : []
    return [...filteredCommands, ...resultItems].slice(0, 30)
  }, [commands, onNavigateTarget, searchResults, trimmedQuery])

  useEffect(() => {
    if (activeIndex >= items.length) {
      setActiveIndex(items.length === 0 ? 0 : items.length - 1)
    }
  }, [activeIndex, items.length])

  useEffect(() => {
    const activeElement = listRef.current?.querySelector<HTMLElement>(
      `[data-index="${activeIndex}"]`,
    )
    activeElement?.scrollIntoView({ block: 'nearest' })
  }, [activeIndex])

  const execute = (item: PaletteItem | undefined) => {
    if (!item) {
      return
    }
    item.action()
    setQuery('')
    onClose()
  }

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      onClose()
      return
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActiveIndex((index) => (items.length === 0 ? 0 : (index + 1) % items.length))
      return
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex((index) =>
        items.length === 0 ? 0 : (index - 1 + items.length) % items.length,
      )
      return
    }
    if (event.key === 'Enter') {
      event.preventDefault()
      execute(items[activeIndex])
    }
  }

  const activeItemId =
    items.length > 0 && items[activeIndex] ? `command-palette-option-${activeIndex}` : undefined

  return (
    <div
      className={`fixed inset-0 z-[60] backdrop-blur-sm flex items-start justify-center pt-24 px-4 ${
        isDark ? 'bg-black/75' : 'bg-slate-900/25'
      }`}
    >
      <button
        type="button"
        aria-label="Close command palette backdrop"
        onClick={onClose}
        className="absolute inset-0 cursor-default"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        data-testid="command-palette"
        className={`relative w-full max-w-lg rounded-2xl backdrop-blur-xl border shadow-2xl overflow-hidden ${
          isDark
            ? 'bg-[#080C12]/96 border-white/[0.10] text-[#F0F9FC]'
            : 'bg-white/95 border-slate-200/90 text-slate-900'
        }`}
      >
        <div
          className={`flex items-center gap-2.5 px-4 h-12 border-b ${
            isDark ? 'border-white/10' : 'border-slate-100'
          }`}
        >
          <Search className="w-4 h-4 text-indigo-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setActiveIndex(0)
            }}
            onKeyDown={handleKeyDown}
            role="combobox"
            aria-expanded="true"
            aria-controls="command-palette-listbox"
            aria-autocomplete="list"
            aria-activedescendant={activeItemId}
            aria-label="Command palette search"
            placeholder="Search nodes, PRs, ADRs, Issues, or return Home..."
            className={`flex-1 min-w-0 bg-transparent text-[12px] placeholder:text-slate-400 focus:outline-none ${
              isDark ? 'text-slate-100' : 'text-slate-900'
            }`}
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="text-slate-400 hover:text-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div
          ref={listRef}
          id="command-palette-listbox"
          role="listbox"
          aria-label="Command palette results"
          className="max-h-72 overflow-y-auto p-1.5 space-y-0.5"
        >
          {items.length === 0 && (
            <div className="px-3 py-6 text-center text-[11px] text-slate-400">
              {trimmedQuery.length > 0 && searchQuery.isPending
                ? 'Searching…'
                : 'No matching commands or results.'}
            </div>
          )}
          {items.map((item, index) => {
            const active = index === activeIndex
            return (
              <button
                key={item.key}
                id={`command-palette-option-${index}`}
                type="button"
                role="option"
                aria-selected={active}
                data-index={index}
                data-testid={`command-palette-item-${item.key}`}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => execute(item)}
                className={`w-full flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-left cursor-pointer ${
                  active
                    ? isDark
                      ? 'bg-indigo-500/15'
                      : 'bg-indigo-50/70'
                    : isDark
                      ? 'hover:bg-indigo-500/10'
                      : 'hover:bg-indigo-50/50'
                }`}
              >
                <div className="min-w-0">
                  <div
                    className={`text-[11.5px] font-semibold truncate ${
                      isDark ? 'text-slate-100' : 'text-slate-900'
                    }`}
                  >
                    {item.title}
                  </div>
                  <div className="text-[10.5px] text-slate-400 truncate">{item.subtitle}</div>
                </div>
                <span
                  className={`ml-3 px-2 py-0.5 rounded-md border text-[9.5px] font-semibold shrink-0 ${
                    isDark
                      ? 'bg-[#0B0F19] border-white/10 text-slate-300'
                      : 'bg-slate-100 border-slate-200 text-slate-600'
                  }`}
                >
                  {item.type}
                </span>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
