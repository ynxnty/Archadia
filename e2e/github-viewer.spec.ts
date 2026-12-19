import { expect, test } from '@playwright/test'
import { createGitFixture, launchArchadia, startGitHubMock, stubOpenDialog } from './fixtures'

test('shows synced pull requests and issues in the cockpit drawers', async () => {
  const mock = await startGitHubMock()
  const fixture = createGitFixture()
  const before = fixture.snapshot()
  const archadia = await launchArchadia({ env: mock.env() })

  try {
    const window = await archadia.application.firstWindow()

    await window.getByRole('button', { name: 'GitHub Authentication settings' }).click()
    await expect(window.getByRole('heading', { name: 'GitHub Authentication' })).toBeVisible()
    await window.getByLabel('Register PAT').fill('github_pat_e2e_secret_token_12345')
    await window.getByRole('button', { name: 'Save PAT' }).click()
    await expect(window.getByRole('heading', { name: 'Authenticated via PAT' })).toBeVisible()
    await window.getByRole('link', { name: 'Back to home' }).click()

    await stubOpenDialog(archadia.application, [{ filePaths: [fixture.path] }])
    await window.getByRole('button', { name: /Register Local Clone/ }).click()
    const dialog = window.getByRole('dialog', { name: 'Register Local Git Clone' })
    await dialog.getByRole('button', { name: /Browse/ }).click()
    await expect(dialog.getByLabel('Repository path')).toHaveValue(fixture.path)
    await dialog.getByRole('button', { name: 'Add Workspace' }).click()
    await expect(dialog).toHaveCount(0)

    await window
      .getByRole('button', { name: /^Recent:.*archadia-fixture\/archadia-fixture/ })
      .click()
    await expect(window.getByTestId('workspace-branch')).toHaveText('main')

    await window.getByRole('button', { name: /^PRs/ }).click()
    const prsDrawer = window.getByRole('region', { name: 'PRs drawer' })
    await expect(prsDrawer).toBeVisible()
    await prsDrawer.getByRole('button', { name: 'Refresh GitHub items' }).click()
    await expect(prsDrawer.getByText('Render architecture nodes')).toBeVisible()
    await expect(prsDrawer.getByText('PR #2')).toBeVisible()

    await window.getByRole('button', { name: /^Issues/ }).click()
    const issuesDrawer = window.getByRole('region', { name: 'Issues drawer' })
    await expect(issuesDrawer).toBeVisible()
    await expect(issuesDrawer.getByText('Show architecture canvas')).toBeVisible()
    await expect(issuesDrawer.getByText('Issue #1')).toBeVisible()
    await expect(issuesDrawer.getByText('type:feat')).toBeVisible()

    await mock.close()
    await issuesDrawer.getByRole('button', { name: 'Refresh GitHub items' }).click()
    await expect(issuesDrawer.getByText('Offline — showing cached GitHub items.')).toBeVisible({
      timeout: 15_000,
    })
    await expect(issuesDrawer.getByText('Show architecture canvas')).toBeVisible()

    await window.getByRole('button', { name: 'Return to Home Screen' }).click()
    await expect(window.getByRole('heading', { name: 'Archadia' })).toBeVisible()
    await expect(window.locator('[data-testid^="workspace-open-pr-count-"]').first()).toContainText(
      '1 PRs',
    )

    expect(fixture.snapshot()).toEqual(before)
  } finally {
    await archadia.close()
    await mock.close()
    fixture.dispose()
  }
})
