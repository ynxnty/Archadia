// @vitest-environment jsdom
import { DEFAULT_APPEARANCE_SETTINGS } from '@shared-contracts/domain'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  type AppearanceSettings,
  type AppearanceStorage,
  UIEnvProvider,
  useUIEnv,
} from './ui-env-context'

function Probe() {
  const env = useUIEnv()

  return (
    <div>
      <output data-testid="theme">{env.theme}</output>
      <output data-testid="is-dark">{String(env.isDark)}</output>
      <output data-testid="motion">{env.motionEnabled ? 'on' : 'off'}</output>
      <output data-testid="reduced-motion">{String(env.prefersReducedMotion)}</output>
      <button type="button" onClick={env.toggleTheme}>
        toggle theme
      </button>
      <button type="button" onClick={env.toggleMotion}>
        toggle motion
      </button>
    </div>
  )
}

function createMemoryStorage(initial?: AppearanceSettings) {
  let value: AppearanceSettings | null = initial ? { ...initial } : null
  const storage: AppearanceStorage = {
    load: vi.fn(async () => value ?? { ...DEFAULT_APPEARANCE_SETTINGS }),
    save: vi.fn(async (settings: AppearanceSettings) => {
      value = { ...settings }
    }),
  }

  return {
    storage,
    get value() {
      return value
    },
  }
}

function installMatchMedia(initialMatches: boolean) {
  let matches = initialMatches
  const listeners = new Set<() => void>()
  const mediaQuery = {
    get matches() {
      return matches
    },
    media: '(prefers-reduced-motion: reduce)',
    addEventListener: (_event: string, listener: () => void) => {
      listeners.add(listener)
    },
    removeEventListener: (_event: string, listener: () => void) => {
      listeners.delete(listener)
    },
  } as unknown as MediaQueryList

  const originalMatchMedia = Object.getOwnPropertyDescriptor(window, 'matchMedia')
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: vi.fn(() => mediaQuery),
  })

  return {
    setMatches(next: boolean) {
      matches = next
      for (const listener of listeners) {
        listener()
      }
    },
    restore() {
      if (originalMatchMedia) {
        Object.defineProperty(window, 'matchMedia', originalMatchMedia)
      } else {
        Reflect.deleteProperty(window, 'matchMedia')
      }
    },
  }
}

afterEach(() => {
  cleanup()
  document.documentElement.classList.remove('dark')
  delete document.documentElement.dataset.theme
  document.documentElement.style.colorScheme = ''
})

describe('UIEnvProvider', () => {
  it('loads persisted theme and animation settings from storage', async () => {
    const memory = createMemoryStorage({ theme: 'dark', motionEnabled: false })

    render(
      <UIEnvProvider storage={memory.storage}>
        <Probe />
      </UIEnvProvider>,
    )

    await waitFor(() => {
      expect(screen.getByTestId('theme').textContent).toBe('dark')
    })
    expect(screen.getByTestId('is-dark').textContent).toBe('true')
    expect(screen.getByTestId('motion').textContent).toBe('off')
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    expect(document.documentElement.dataset.theme).toBe('dark')
  })

  it('toggles the theme with Cmd+Shift+L and Ctrl+Shift+L', async () => {
    const memory = createMemoryStorage()

    render(
      <UIEnvProvider storage={memory.storage}>
        <Probe />
      </UIEnvProvider>,
    )

    await waitFor(() => {
      expect(memory.storage.load).toHaveBeenCalled()
    })

    const notPrevented = fireEvent.keyDown(window, { key: 'L', metaKey: true, shiftKey: true })
    expect(notPrevented).toBe(false)

    await waitFor(() => {
      expect(screen.getByTestId('theme').textContent).toBe('dark')
    })
    await waitFor(() => {
      expect(memory.storage.save).toHaveBeenLastCalledWith({ theme: 'dark', motionEnabled: true })
    })

    fireEvent.keyDown(window, { key: 'l', ctrlKey: true, shiftKey: true })
    await waitFor(() => {
      expect(screen.getByTestId('theme').textContent).toBe('light')
    })
  })

  it('persists toggled theme and animation settings across remounts', async () => {
    const memory = createMemoryStorage()
    const first = render(
      <UIEnvProvider storage={memory.storage}>
        <Probe />
      </UIEnvProvider>,
    )

    await waitFor(() => {
      expect(memory.storage.load).toHaveBeenCalledTimes(1)
    })

    fireEvent.click(screen.getByRole('button', { name: 'toggle theme' }))
    fireEvent.click(screen.getByRole('button', { name: 'toggle motion' }))

    await waitFor(() => {
      expect(memory.value).toEqual({ theme: 'dark', motionEnabled: false })
    })

    first.unmount()

    render(
      <UIEnvProvider storage={memory.storage}>
        <Probe />
      </UIEnvProvider>,
    )

    await waitFor(() => {
      expect(screen.getByTestId('theme').textContent).toBe('dark')
    })
    expect(screen.getByTestId('motion').textContent).toBe('off')
  })

  it('disables animation when the OS requests reduced motion', async () => {
    const media = installMatchMedia(false)

    try {
      render(
        <UIEnvProvider initialSettings={{ theme: 'light', motionEnabled: true }}>
          <Probe />
        </UIEnvProvider>,
      )

      expect(screen.getByTestId('motion').textContent).toBe('on')
      expect(screen.getByTestId('reduced-motion').textContent).toBe('false')

      act(() => {
        media.setMatches(true)
      })

      expect(screen.getByTestId('reduced-motion').textContent).toBe('true')
      expect(screen.getByTestId('motion').textContent).toBe('off')
    } finally {
      media.restore()
    }
  })

  it('starts with animation disabled when OS reduced motion is already enabled', () => {
    const media = installMatchMedia(true)
    const memory = createMemoryStorage({ theme: 'light', motionEnabled: true })

    try {
      render(
        <UIEnvProvider storage={memory.storage}>
          <Probe />
        </UIEnvProvider>,
      )

      expect(screen.getByTestId('motion').textContent).toBe('off')
    } finally {
      media.restore()
    }
  })

  it('throws when useUIEnv is used outside UIEnvProvider', () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})

    try {
      expect(() => render(<Probe />)).toThrow('useUIEnv must be used within a UIEnvProvider')
    } finally {
      consoleError.mockRestore()
    }
  })
})
