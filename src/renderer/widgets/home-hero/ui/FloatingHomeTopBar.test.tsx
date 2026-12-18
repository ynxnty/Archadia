// @vitest-environment jsdom
import type { GithubAuthStatus, UpdateCheckResult } from '@shared-contracts/domain'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { type Theme, UIEnvProvider } from '@/shared/config'
import { FloatingHomeTopBar } from './FloatingHomeTopBar'

const unauthenticatedStatus: GithubAuthStatus = {
  authenticated: false,
  method: 'unauthenticated',
  keyringAvailable: true,
  pat: { configured: false, storage: null },
  ghCli: { available: true, authenticated: false },
}

const updateAvailable: UpdateCheckResult = {
  status: 'update-available',
  currentVersion: '1.2.3',
  latestVersion: '1.4.0',
  releaseUrl: 'https://github.com/ynxnty/Archadia/releases/tag/v1.4.0',
  checkedAt: '2026-12-18T00:00:00.000Z',
}

function renderTopBar(options: {
  version?: string
  theme?: Theme
  motionEnabled?: boolean
  updateResult?: UpdateCheckResult
  checkingForUpdates?: boolean
  authStatus?: GithubAuthStatus
  onOpenAuth?: () => void
  onCheckForUpdates?: () => void
}) {
  const {
    version = '1.2.3',
    theme = 'light',
    motionEnabled = true,
    updateResult,
    checkingForUpdates,
    authStatus,
    onOpenAuth,
    onCheckForUpdates,
  } = options
  return render(
    <UIEnvProvider initialSettings={{ theme, motionEnabled }}>
      <FloatingHomeTopBar
        version={version}
        updateResult={updateResult}
        checkingForUpdates={checkingForUpdates}
        authStatus={authStatus}
        onOpenAuth={onOpenAuth}
        onCheckForUpdates={onCheckForUpdates}
      />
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
    expect(screen.queryByRole('link', { name: /View release/ })).toBeNull()
    expect(versionButton.getAttribute('aria-expanded')).toBe('true')
  })

  it('shows the release page link in the version popover when an update is available', () => {
    renderTopBar({ version: '1.2.3', updateResult: updateAvailable })

    fireEvent.click(screen.getByRole('button', { name: /v1\.2\.3/ }))

    const popover = screen.getByRole('dialog', { name: 'Archadia Desktop version' })
    expect(popover.textContent).toContain('Update available')
    expect(popover.textContent).toContain('Latest: v1.4.0')

    const releaseLink = screen.getByRole('link', { name: 'View release v1.4.0 on GitHub' })
    expect(releaseLink.getAttribute('href')).toBe(updateAvailable.releaseUrl)
    expect(releaseLink.getAttribute('target')).toBe('_blank')
    expect(releaseLink.getAttribute('rel')).toContain('noopener')
  })

  it('shows a failed check state without a release link', () => {
    renderTopBar({
      version: '1.2.3',
      updateResult: {
        status: 'check-failed',
        currentVersion: '1.2.3',
        latestVersion: null,
        releaseUrl: null,
        checkedAt: '2026-12-18T00:00:00.000Z',
      },
    })

    fireEvent.click(screen.getByRole('button', { name: /v1\.2\.3/ }))
    const popover = screen.getByRole('dialog', { name: 'Archadia Desktop version' })
    expect(popover.textContent).toContain('Check failed')
    expect(screen.queryByRole('link', { name: /View release/ })).toBeNull()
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

  it('shows the auth chip for the current method and invokes the auth callback', () => {
    const onOpenAuth = vi.fn()
    renderTopBar({ authStatus: unauthenticatedStatus, onOpenAuth })

    const authButton = screen.getByRole('button', { name: 'GitHub Authentication settings' })
    expect(authButton.textContent).toContain('Unauthenticated')
    fireEvent.click(authButton)
    expect(onOpenAuth).toHaveBeenCalledTimes(1)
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
