import { expect, test } from '@playwright/test'
import {
  createGitFixture,
  defaultGitHubFixture,
  launchArchadia,
  startGitHubMock,
  stubOpenDialog,
} from './fixtures'

test('shows impacted components, mapped changed files, and unmapped files in PR detail', async () => {
  const mock = await startGitHubMock({
    fixture: {
      pulls: defaultGitHubFixture.pulls.map((pull) => ({ ...pull, changed_files: 2 })),
      pullFiles: {
        2: [
          ...(defaultGitHubFixture.pullFiles[2] ?? []),
          {
            filename: 'README.md',
            status: 'modified',
            additions: 2,
            deletions: 1,
            changes: 3,
          },
        ],
      },
    },
  })
  const fixture = createGitFixture()
  const before = fixture.snapshot()
  const archadia = await launchArchadia({ env: mock.env() })

  try {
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

    const mappedRow = prDetail.getByTestId('pr-changed-file-src/renderer/app/index.tsx')
    await expect(mappedRow).toContainText('Renderer FSD')

    const impacted = prDetail.getByTestId('pr-impacted-component-renderer_fsd')
    await expect(impacted).toBeVisible()
    await expect(impacted).toContainText('Renderer FSD')
    await expect(impacted).toContainText('1 file')
    await expect(impacted).toContainText('+15')
    await expect(impacted).toContainText('-3')

    await expect(prDetail.getByTestId('pr-unmapped-group')).toContainText('Unmapped (1)')
    const unmappedRow = prDetail.getByTestId('pr-unmapped-file-README.md')
    await expect(unmappedRow).toContainText('README.md')
    await expect(unmappedRow).toContainText('Unmapped')

    expect(fixture.snapshot()).toEqual(before)
  } finally {
    await archadia.close()
    await mock.close()
    fixture.dispose()
  }
})
