import {
  type AppearanceSettings,
  DEFAULT_APPEARANCE_SETTINGS,
  type Theme,
} from '@shared-contracts/domain'
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'

export type { AppearanceSettings, Theme }

export interface AppearanceStorage {
  load: () => Promise<AppearanceSettings> | AppearanceSettings
  save: (settings: AppearanceSettings) => Promise<unknown> | unknown
}

export interface UIEnv {
  theme: Theme
  isDark: boolean
  toggleTheme: () => void
  setTheme: (theme: Theme) => void
  motionEnabled: boolean
  toggleMotion: () => void
  setMotionEnabled: (enabled: boolean) => void
  prefersReducedMotion: boolean
}

export const UIEnvContext = createContext<UIEnv | null>(null)

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'

function getReducedMotionMediaQuery(): MediaQueryList | null {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return null
  }
  return window.matchMedia(REDUCED_MOTION_QUERY)
}

function getReducedMotionSnapshot(): boolean {
  return getReducedMotionMediaQuery()?.matches ?? false
}

function subscribeReducedMotion(onChange: () => void): () => void {
  const mediaQuery = getReducedMotionMediaQuery()
  if (!mediaQuery) {
    return () => {}
  }

  mediaQuery.addEventListener('change', onChange)
  return () => {
    mediaQuery.removeEventListener('change', onChange)
  }
}

function serializeSettings(settings: AppearanceSettings): string {
  return JSON.stringify(settings)
}

export interface UIEnvProviderProps {
  children: ReactNode
  storage?: AppearanceStorage | undefined
  initialSettings?: AppearanceSettings | undefined
}

export function UIEnvProvider({
  children,
  storage,
  initialSettings = DEFAULT_APPEARANCE_SETTINGS,
}: UIEnvProviderProps) {
  const [settings, setSettings] = useState<AppearanceSettings>(() => ({ ...initialSettings }))
  const [hydrated, setHydrated] = useState(storage === undefined)
  const lastSavedRef = useRef<string | null>(null)
  const userChangedRef = useRef(false)
  const prefersReducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    () => false,
  )

  useEffect(() => {
    if (!storage) {
      return
    }

    let cancelled = false
    Promise.resolve(storage.load())
      .then((loaded) => {
        if (cancelled) {
          return
        }
        if (!userChangedRef.current) {
          setSettings(loaded)
          lastSavedRef.current = serializeSettings(loaded)
        }
        setHydrated(true)
      })
      .catch(() => {
        if (!cancelled) {
          setHydrated(true)
        }
      })

    return () => {
      cancelled = true
    }
  }, [storage])

  useEffect(() => {
    if (!storage || !hydrated) {
      return
    }

    const serialized = serializeSettings(settings)
    if (lastSavedRef.current === serialized) {
      return
    }

    lastSavedRef.current = serialized
    Promise.resolve(storage.save(settings)).catch(() => {
      if (lastSavedRef.current === serialized) {
        lastSavedRef.current = null
      }
    })
  }, [hydrated, settings, storage])

  const setTheme = useCallback((theme: Theme) => {
    userChangedRef.current = true
    setSettings((previous) => (previous.theme === theme ? previous : { ...previous, theme }))
  }, [])

  const toggleTheme = useCallback(() => {
    userChangedRef.current = true
    setSettings((previous) => ({
      ...previous,
      theme: previous.theme === 'light' ? 'dark' : 'light',
    }))
  }, [])

  const setMotionEnabled = useCallback((enabled: boolean) => {
    userChangedRef.current = true
    setSettings((previous) =>
      previous.motionEnabled === enabled ? previous : { ...previous, motionEnabled: enabled },
    )
  }, [])

  const toggleMotion = useCallback(() => {
    userChangedRef.current = true
    setSettings((previous) => ({ ...previous, motionEnabled: !previous.motionEnabled }))
  }, [])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.shiftKey && event.key.toLowerCase() === 'l') {
        event.preventDefault()
        toggleTheme()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [toggleTheme])

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', settings.theme === 'dark')
    root.dataset.theme = settings.theme
    root.style.colorScheme = settings.theme
  }, [settings.theme])

  const motionEnabled = settings.motionEnabled && !prefersReducedMotion
  const isDark = settings.theme === 'dark'

  const value = useMemo<UIEnv>(
    () => ({
      theme: settings.theme,
      isDark,
      toggleTheme,
      setTheme,
      motionEnabled,
      toggleMotion,
      setMotionEnabled,
      prefersReducedMotion,
    }),
    [
      isDark,
      motionEnabled,
      prefersReducedMotion,
      setMotionEnabled,
      setTheme,
      settings.theme,
      toggleMotion,
      toggleTheme,
    ],
  )

  return <UIEnvContext.Provider value={value}>{children}</UIEnvContext.Provider>
}

export function useUIEnv(): UIEnv {
  const value = useContext(UIEnvContext)
  if (!value) {
    throw new Error('useUIEnv must be used within a UIEnvProvider')
  }
  return value
}
