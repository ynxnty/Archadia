// @vitest-environment jsdom
import type { GithubPullRequest } from '@shared-contracts/domain'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { UIEnvProvider } from '@/shared/config'
import { usePrImpactOverlayStore } from '../model/pr-impact-overlay-store'
import { PrImpactDropdown } from './PrImpactDropdown'

const pullRequest: GithubPullRequest = {
  number: 2,
  title: 'Render architecture nodes',
  state: 'open',
  body: 'Closes #1',
  authorLogin: 'archadia-e2e',
  headRef: 'feature/architecture-canvas',
  baseRef: 'main',
  additions: 15,
  deletions: 3,
  changedFiles: 1,
  htmlUrl: 'https://github.com/archadia-fixture/archadia-fixture/pull/2',
  closedAt: null,
  mergedAt: null,
  updatedAt: null,
}

beforeEach(() => {
  usePrImpactOverlayStore.setState({ overlayPrNumber: null })
})

afterEach(() => {
  cleanup()
})

describe('PrImpactDropdown', () => {
  it('shows baseline state and selects a PR for the overlay', () => {
    render(
      <UIEnvProvider initialSettings={{ theme: 'dark', motionEnabled: true }}>
        <PrImpactDropdown pullRequests={[pullRequest]} />
      </UIEnvProvider>,
    )

    const trigger = screen.getByTestId('pr-impact-dropdown-trigger')
    expect(trigger.textContent).toContain('Impact: None')

    fireEvent.click(trigger)
    fireEvent.click(screen.getByTestId('pr-impact-option-2'))

    expect(usePrImpactOverlayStore.getState().overlayPrNumber).toBe(2)
    expect(screen.getByTestId('pr-impact-dropdown-trigger').textContent).toContain(
      'PR #2: Render architecture nodes',
    )

    fireEvent.click(screen.getByTestId('pr-impact-dropdown-trigger'))
    fireEvent.click(screen.getByTestId('pr-impact-option-none'))
    expect(usePrImpactOverlayStore.getState().overlayPrNumber).toBeNull()
  })
})
