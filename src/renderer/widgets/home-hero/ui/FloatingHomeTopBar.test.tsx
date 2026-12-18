// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { type Theme, UIEnvProvider } from '@/shared/config'
import { FloatingHomeTopBar } from './FloatingHomeTopBar'

function renderTopBar(options: {
  version?: string
  theme?: Theme
  motionEnabled?: boolean
  onCheckForUpdates?: () => void
}) {
  const { version = '1.2.3', theme = 'light', motionEnabled = true, onCheckForUpdates } = options
  return render(
    <UIEnvProvider initialSettings={{ theme, motionEnabled }}>
      <FloatingHomeTopBar version={version} onCheckForUpdates={onCheckForUpdates} />
    </UIEnvProvider>,
  )
}

afterEach(() => {
  cleanup()
})

describe('FloatingHomeTopBar', () => {
  it('shows the app version and opens the version popover on click', () => {
    renderTopBar({ version: '1.2.3' })

    const versionButton = screen.getByRole('button', { name: /v1\.2\.3/ })
    expect(screen.queryByRole('dialog', { name: 'Archadia Desktop version' })).toBeNull()

    fireEvent.click(versionButton)

    const popover = screen.getByRole('dialog', { name: 'Archadia Desktop version' })
    expect(popover.textContent).toContain('Version: v1.2.3 (unsigned preview)')
    expect(popover.textContent).toContain('Up to date')
    expect(popover.textContent).toContain('Check for Updates')
    expect(versionButton.getAttribute('aria-expanded')).toBe('true')
  })

  it('closes the popover on Escape and invokes the update callback', () => {
    const onCheckForUpdates = vi.fn()
    renderTopBar({ onCheckForUpdates })

    fireEvent.click(screen.getByRole('button', { name: /v1\.2\.3/ }))
    fireEvent.click(screen.getByRole('button', { name: /Check for Updates/ }))
    expect(onCheckForUpdates).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('dialog')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: /v1\.2\.3/ }))
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('toggles the theme from the top bar', () => {
    renderTopBar({ theme: 'light' })

    const themeButton = screen.getByRole('button', { name: /Light/ })
    fireEvent.click(themeButton)

    expect(screen.getByRole('button', { name: /Dark/ })).toBeTruthy()
  })

  it('omits animation classes when motion is disabled', () => {
    renderTopBar({ motionEnabled: false })
    expect(
      screen.getByRole('button', { name: /v1\.2\.3/ }).parentElement?.parentElement?.className,
    ).not.toContain('transition-all')

    fireEvent.click(screen.getByRole('button', { name: /v1\.2\.3/ }))
    const popover = screen.getByRole('dialog', { name: 'Archadia Desktop version' })
    expect(popover.className).not.toContain('animate-pop-in')
  })
})
