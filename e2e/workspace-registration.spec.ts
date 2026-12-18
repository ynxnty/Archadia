import { expect, test } from '@playwright/test'
import { createGitFixture, launchArchadia, stubOpenDialog } from './fixtures'

test('registers a workspace through the stubbed folder dialog and lists it on home', async () => {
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

    await expect(
      window.getByRole('button', { name: /^Recent:.*archadia-fixture\/archadia-fixture/ }),
    ).toBeVisible()
    await expect(window.getByText(fixture.path, { exact: false })).toBeVisible()
    await expect(window.getByText(/Registered archadia-fixture\/archadia-fixture/)).toBeVisible()

    expect(fixture.snapshot()).toEqual(before)

    await window
      .getByRole('button', { name: 'Unregister archadia-fixture/archadia-fixture' })
      .click()
    await expect(window.getByRole('heading', { name: 'Workspace がまだありません' })).toBeVisible()
    await expect(window.getByText('Unregistered archadia-fixture/archadia-fixture')).toBeVisible()
  } finally {
    await archadia.close()
    fixture.dispose()
  }
})
