import { expect, test } from '@playwright/test'
import { createGitFixture, launchArchadia, stubOpenDialog } from './fixtures'

const validAelFiles = {
  '.ael/kcl.mod': [
    '[package]',
    'name = "archadia-fixture"',
    'version = "0.1.0"',
    '',
    '[dependencies]',
    'ael = { path = ".gen/ael" }',
    '',
  ].join('\n'),
  '.ael/system.k': [
    'import ael',
    'import ael.ref',
    '',
    'ael.Component("alpha") {',
    '    runtime = "electron_main"',
    '    title = "Alpha"',
    '    statement = "Alpha component."',
    '}',
    '',
  ].join('\n'),
}

test('shows AEL Status on home and header and updates it when a fixture violation is added', async () => {
  const fixture = createGitFixture({ copyAel: false, files: validAelFiles })
  const before = fixture.snapshot()
  const archadia = await launchArchadia()

  try {
    const window = await archadia.application.firstWindow()

    await stubOpenDialog(archadia.application, [{ filePaths: [fixture.path] }])
    await window.getByRole('button', { name: /Register Local Clone/ }).click()
    const dialog = window.getByRole('dialog', { name: 'Register Local Git Clone' })
    await dialog.getByRole('button', { name: /Browse/ }).click()
    await expect(dialog.getByLabel('Repository path')).toHaveValue(fixture.path)
    await dialog.getByRole('button', { name: 'Add Workspace' }).click()
    await expect(dialog).toHaveCount(0)

    const homeStatus = window.locator('[data-testid^="workspace-ael-status-"]').first()
    await expect(homeStatus).toHaveText('Valid', { timeout: 15_000 })

    await window
      .getByRole('button', { name: /^Recent:.*archadia-fixture\/archadia-fixture/ })
      .click()
    await expect(window.getByTestId('workspace-watcher-status')).toBeVisible()
    await expect(window.getByTestId('workspace-ael-status')).toHaveText('Valid', {
      timeout: 15_000,
    })

    fixture.writeFile(
      '.ael/system.k',
      `${validAelFiles['.ael/system.k']}\n# Unapproved edit produces a violation.\n`,
    )

    await expect(window.getByTestId('workspace-ael-status')).toHaveText('1 violation', {
      timeout: 15_000,
    })

    await window.getByRole('button', { name: 'Return to Home Screen' }).click()
    await expect(window.getByRole('heading', { name: 'Archadia' })).toBeVisible()
    await expect(homeStatus).toHaveText('1 violation', { timeout: 15_000 })

    expect(fixture.snapshot()).toMatchObject({
      head: before.head,
      status: ' M .ael/system.k\n',
      staged: '',
    })
  } finally {
    await archadia.close()
    fixture.dispose()
  }
})
