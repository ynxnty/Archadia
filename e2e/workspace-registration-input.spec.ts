import { join } from 'node:path'
import { expect, test } from '@playwright/test'
import { createGitFixture, launchArchadia, stubOpenDialog } from './fixtures'

test('registers a workspace by typing a path and normalizes a subdirectory to the repository root', async () => {
  const fixture = createGitFixture()
  const before = fixture.snapshot()
  const archadia = await launchArchadia()

  try {
    const window = await archadia.application.firstWindow()
    await stubOpenDialog(archadia.application, [{ canceled: true }])

    await window.getByRole('button', { name: /Register Local Clone/ }).click()
    const dialog = window.getByRole('dialog', { name: 'Register Local Git Clone' })
    await expect(dialog).toBeVisible()

    const subdirectory = join(fixture.path, 'docs')
    await dialog.getByLabel('Repository path').fill(subdirectory)
    await dialog.getByRole('button', { name: 'Add Workspace' }).click()
    await expect(dialog).toHaveCount(0)

    await expect(
      window.getByRole('button', { name: /^Recent:.*archadia-fixture\/archadia-fixture/ }),
    ).toBeVisible()
    await expect(window.getByText(/normalized to repository root/)).toBeVisible()
    await expect(window.getByText(fixture.path, { exact: false })).toBeVisible()
    await expect(window.getByText(subdirectory, { exact: false })).toHaveCount(0)

    expect(fixture.snapshot()).toEqual(before)
  } finally {
    await archadia.close()
    fixture.dispose()
  }
})
