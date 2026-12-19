import { expect, test } from '@playwright/test'
import { createGitFixture, launchArchadia, stubOpenDialog } from './fixtures'

test('renders the AEL architecture diagram on the spatial canvas and selects nodes', async () => {
  const fixture = createGitFixture()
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

    await window
      .getByRole('button', { name: /^Recent:.*archadia-fixture\/archadia-fixture/ })
      .click()

    await expect(window.getByText('Renderer FSD')).toBeVisible({ timeout: 15_000 })
    await expect(window.getByText('oRPC Bridge')).toBeVisible()
    await expect(window.getByTestId('canvas-zoom-percent')).toContainText('%')
    await expect(window.getByRole('button', { name: 'Fit View' })).toBeVisible()
    await expect(window.getByRole('button', { name: 'Reset Node Positions' })).toBeVisible()

    const rendererNode = window.getByTestId('arch-node-renderer_fsd')
    await expect(rendererNode).toHaveAttribute('data-visual-state', 'default')
    await rendererNode.click()
    await expect(rendererNode).toHaveAttribute('data-visual-state', 'selected')
  } finally {
    await archadia.close()
    fixture.dispose()
  }
})

test('shows the AEL introduction empty state when the workspace has no .ael directory', async () => {
  const fixture = createGitFixture({ copyAel: false })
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

    await window
      .getByRole('button', { name: /^Recent:.*archadia-fixture\/archadia-fixture/ })
      .click()

    await expect(window.getByTestId('architecture-canvas-empty-state')).toContainText(
      'AEL Spec がありません',
      { timeout: 15_000 },
    )
  } finally {
    await archadia.close()
    fixture.dispose()
  }
})
