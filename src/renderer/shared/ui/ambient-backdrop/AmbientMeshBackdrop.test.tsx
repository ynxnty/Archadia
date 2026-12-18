// @vitest-environment jsdom
import { act, cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { type Theme, UIEnvProvider } from '@/shared/config'
import { AmbientMeshBackdrop } from './AmbientMeshBackdrop'

function renderBackdrop(options: {
  theme?: Theme
  motionEnabled?: boolean
  isPrImpactActive?: boolean
}) {
  const { theme = 'light', motionEnabled = true, isPrImpactActive = false } = options
  return render(
    <UIEnvProvider initialSettings={{ theme, motionEnabled }}>
      <AmbientMeshBackdrop isPrImpactActive={isPrImpactActive} />
    </UIEnvProvider>,
  )
}

function installMatchMedia(matches: boolean) {
  const mediaQuery = {
    matches,
    media: '(prefers-reduced-motion: reduce)',
    addEventListener: () => {},
    removeEventListener: () => {},
  } as unknown as MediaQueryList
  const originalMatchMedia = Object.getOwnPropertyDescriptor(window, 'matchMedia')
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: vi.fn(() => mediaQuery),
  })

  return () => {
    if (originalMatchMedia) {
      Object.defineProperty(window, 'matchMedia', originalMatchMedia)
    } else {
      Reflect.deleteProperty(window, 'matchMedia')
    }
  }
}

afterEach(() => {
  cleanup()
})

describe('AmbientMeshBackdrop', () => {
  it('renders decorative animated aurora blobs in light theme', () => {
    const { container } = renderBackdrop({ theme: 'light' })

    const root = container.firstElementChild
    expect(root?.getAttribute('aria-hidden')).toBe('true')
    expect(container.querySelectorAll('[class*="animate-aurora"]').length).toBe(2)
  })

  it('renders the dark theme mesh and single animated blob', () => {
    const { container } = renderBackdrop({ theme: 'dark' })

    expect(container.querySelectorAll('[class*="animate-aurora"]').length).toBe(1)
    const layer = container.querySelector('[style*="radial-gradient"]')
    expect(layer).not.toBeNull()
  })

  it('switches to the PR impact palette when active', () => {
    const { container } = renderBackdrop({ theme: 'light', isPrImpactActive: true })

    const blob = container.querySelector('[class*="animate-aurora"]')
    expect(blob?.getAttribute('class')).toContain('from-amber-300/40')
  })

  it('renders a static backdrop when animation is disabled', () => {
    const { container } = renderBackdrop({ theme: 'light', motionEnabled: false })

    expect(container.querySelectorAll('[class*="animate-aurora"]').length).toBe(0)
  })

  it('renders a static backdrop when the OS requests reduced motion', () => {
    const restoreMatchMedia = installMatchMedia(true)

    try {
      const { container } = renderBackdrop({ theme: 'light', motionEnabled: true })
      expect(container.querySelectorAll('[class*="animate-aurora"]').length).toBe(0)
    } finally {
      restoreMatchMedia()
    }
  })

  it('stops animating when OS reduced motion changes at runtime', () => {
    let matches = false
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

    try {
      const { container } = renderBackdrop({ theme: 'light', motionEnabled: true })
      expect(container.querySelectorAll('[class*="animate-aurora"]').length).toBe(2)

      act(() => {
        matches = true
        for (const listener of listeners) {
          listener()
        }
      })

      expect(container.querySelectorAll('[class*="animate-aurora"]').length).toBe(0)
    } finally {
      if (originalMatchMedia) {
        Object.defineProperty(window, 'matchMedia', originalMatchMedia)
      } else {
        Reflect.deleteProperty(window, 'matchMedia')
      }
    }
  })
})
