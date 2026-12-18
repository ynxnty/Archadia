// @vitest-environment jsdom
import type { GithubAuthStatus } from '@shared-contracts/domain'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { UIEnvProvider } from '@/shared/config'
import { UnauthenticatedIssuePrNotice } from './UnauthenticatedIssuePrNotice'

const unauthenticatedStatus: GithubAuthStatus = {
  authenticated: false,
  method: 'unauthenticated',
  keyringAvailable: true,
  pat: { configured: false, storage: null },
  ghCli: { available: true, authenticated: false },
}

afterEach(() => {
  cleanup()
})

describe('UnauthenticatedIssuePrNotice', () => {
  it('shows guidance in the Issue / PR area and opens auth settings', () => {
    const onOpenAuth = vi.fn()
    render(
      <UIEnvProvider initialSettings={{ theme: 'light', motionEnabled: true }}>
        <UnauthenticatedIssuePrNotice status={unauthenticatedStatus} onOpenAuth={onOpenAuth} />
      </UIEnvProvider>,
    )

    expect(screen.getByRole('heading', { name: 'GitHub に未認証です' })).toBeTruthy()
    expect(screen.getByText('gh CLI: installed · not logged in')).toBeTruthy()
    expect(screen.getByText('PAT: not registered')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'GitHub 認証画面を開く' }))
    expect(onOpenAuth).toHaveBeenCalledTimes(1)
  })
})
