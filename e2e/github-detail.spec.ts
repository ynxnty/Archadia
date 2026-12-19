import { expect, test } from '@playwright/test'
import {
  createGitFixture,
  defaultGitHubFixture,
  getOpenedExternalUrls,
  launchArchadia,
  startGitHubMock,
  stubOpenDialog,
  stubOpenExternal,
} from './fixtures'

test('opens PR and Issue details, shows the file limit warning, and deep-links to GitHub', async () => {
  const mock = await startGitHubMock({
    fixture: {
      pulls: defaultGitHubFixture.pulls.map((pull) => ({ ...pull, changed_files: 3001 })),
    },
  })
  const fixture = createGitFixture()
  const before = fixture.snapshot()
  const archadia = await launchArchadia({ env: mock.env() })

  try {
    await stubOpenExternal(archadia.application)
    const window = await archadia.application.firstWindow()

    await window.getByRole('button', { name: 'GitHub Authentication settings' }).click()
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

    await window.getByRole('button', { name: /^PRs/ }).click()
    const prsDrawer = window.getByRole('region', { name: 'PRs drawer' })
    await prsDrawer.getByRole('button', { name: 'Refresh GitHub items' }).click()
    await prsDrawer.getByRole('button', { name: 'Open PR #2: Render architecture nodes' }).click()

    const prDetail = window.getByRole('dialog', { name: 'PR #2 detail' })
    await expect(prDetail).toBeVisible()
    await expect(prDetail.getByText('Render architecture nodes')).toBeVisible()
    await expect(prDetail.getByText('@archadia-e2e')).toBeVisible()
    await expect(prDetail.getByText('feature/architecture-canvas → main')).toBeVisible()
    await expect(prDetail.getByText('Closes #1')).toBeVisible()
    await expect(prDetail.getByTestId('pr-changed-file-src/renderer/app/index.tsx')).toBeVisible()
    await expect(prDetail.getByTestId('pr-files-limit-warning')).toBeVisible()

    await prDetail.getByRole('button', { name: 'Open PR #2 on GitHub' }).click()
    await expect
      .poll(() => getOpenedExternalUrls(archadia.application))
      .toEqual(['https://github.com/archadia-fixture/archadia-fixture/pull/2'])

    await prDetail.getByRole('button', { name: 'Open PR #2 files tab on GitHub' }).click()
    await expect
      .poll(() => getOpenedExternalUrls(archadia.application))
      .toEqual([
        'https://github.com/archadia-fixture/archadia-fixture/pull/2',
        'https://github.com/archadia-fixture/archadia-fixture/pull/2/files',
      ])

    await prDetail.getByRole('button', { name: 'Close PR detail' }).click()
    await expect(prDetail).toHaveCount(0)

    await window.getByRole('button', { name: /^Issues/ }).click()
    const issuesDrawer = window.getByRole('region', { name: 'Issues drawer' })
    await issuesDrawer
      .getByRole('button', { name: 'Open Issue #1: Show architecture canvas' })
      .click()
    const issueDetail = window.getByRole('dialog', { name: 'Issue #1 detail' })
    await expect(issueDetail).toBeVisible()
    await expect(issueDetail.getByText('Show architecture canvas')).toBeVisible()
    await expect(issueDetail.getByText('type:feat')).toBeVisible()

    await issueDetail.getByRole('button', { name: 'Open Issue #1 on GitHub' }).click()
    await expect
      .poll(() => getOpenedExternalUrls(archadia.application))
      .toEqual([
        'https://github.com/archadia-fixture/archadia-fixture/pull/2',
        'https://github.com/archadia-fixture/archadia-fixture/pull/2/files',
        'https://github.com/archadia-fixture/archadia-fixture/issues/1',
      ])

    expect(fixture.snapshot()).toEqual(before)
  } finally {
    await archadia.close()
    await mock.close()
    fixture.dispose()
  }
})
