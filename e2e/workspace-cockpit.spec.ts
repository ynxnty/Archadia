import { expect, test } from '@playwright/test'
import { createGitFixture, launchArchadia, stubOpenDialog } from './fixtures'

test('updates the workspace header when the fixture branch changes without modifying the fixture', async () => {
  const fixture = createGitFixture()
  const before = fixture.snapshot()
  const archadia = await launchArchadia()

  try {
    const window = await archadia.application.firstWindow()

    await stubOpenDialog(archadia.application, [{ filePaths: [fixture.path] }])
    await window.getByRole('button', { name: /Register Local Clone/ }).click()
    const dialog = window.getByRole('dialog', { name: 'Register Local Git Clone' })
    await expect(dialog).toBeVisible()
    await dialog.getByRole('button', { name: /Browse/ }).click()
    await expect(dialog.getByLabel('Repository path')).toHaveValue(fixture.path)
    await dialog.getByRole('button', { name: 'Add Workspace' }).click()
    await expect(dialog).toHaveCount(0)

    await window
      .getByRole('button', { name: /^Recent:.*archadia-fixture\/archadia-fixture/ })
      .click()

    await expect(
      window.getByText('archadia-fixture/archadia-fixture', { exact: true }),
    ).toBeVisible()
    await expect(window.getByTestId('workspace-branch')).toHaveText('main')
    await expect(window.getByTestId('workspace-watcher-status')).toBeVisible()

    await window.getByRole('button', { name: 'Split-Pane IDE' }).click()
    await expect(window.getByRole('region', { name: 'Split-Pane IDE' })).toBeVisible()
    await window.getByRole('button', { name: 'Spatial Canvas' }).click()
    await expect(window.getByRole('region', { name: 'Spatial Canvas' })).toBeVisible()

    const switchedBranch = 'feature/very-long-branch-name-for-header-truncation'
    fixture.git(['checkout', '-b', switchedBranch])

    await expect(window.getByTestId('workspace-branch')).toHaveText(switchedBranch)
    expect(fixture.snapshot()).toEqual(before)

    await window.getByRole('button', { name: 'Return to Home Screen' }).click()
    await expect(window.getByRole('heading', { name: 'Archadia' })).toBeVisible()
  } finally {
    await archadia.close()
    fixture.dispose()
  }
})
