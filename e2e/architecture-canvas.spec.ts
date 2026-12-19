import { expect, test } from '@playwright/test'
import { createGitFixture, launchArchadia, stubOpenDialog } from './fixtures'

test('renders the AEL architecture diagram on the spatial canvas and selects nodes', async () => {
  const fixture = createGitFixture()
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

    const inspector = window.getByTestId('component-inspector')
    await expect(inspector).toBeVisible()
    await expect(inspector.getByText('Renderer FSD')).toBeVisible()
    await expect(inspector.getByText('RENDERER · renderer_fsd')).toBeVisible()
    await expect(inspector.getByTestId('component-inspector-description')).toContainText(
      'Owns the FSD layers',
    )
    await expect(inspector.getByTestId('component-inspector-owns')).toContainText('src/renderer/**')
    await expect(
      inspector.getByTestId('component-inspector-invariant-renderer_import_isolation'),
    ).toContainText('Renderer import isolation')
    await expect(inspector.getByTestId('component-inspector-related-prs')).toBeVisible()
    await expect(inspector.getByTestId('component-inspector-related-adrs')).toBeVisible()

    await inspector.getByRole('button', { name: 'Close Component Inspector' }).click()
    await expect(inspector).toHaveCount(0)

    await rendererNode.click()
    await expect(window.getByTestId('component-inspector')).toBeVisible()

    expect(fixture.snapshot()).toEqual(before)
  } finally {
    await archadia.close()
    fixture.dispose()
  }
})

test('shows the AEL introduction empty state when the workspace has no .ael directory', async () => {
  const fixture = createGitFixture({ copyAel: false })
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

    await window
      .getByRole('button', { name: /^Recent:.*archadia-fixture\/archadia-fixture/ })
      .click()

    await expect(window.getByTestId('architecture-canvas-empty-state')).toContainText(
      'AEL Spec がありません',
      { timeout: 15_000 },
    )

    expect(fixture.snapshot()).toEqual(before)
  } finally {
    await archadia.close()
    fixture.dispose()
  }
})
