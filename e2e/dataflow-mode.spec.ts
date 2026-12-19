import { type ElectronApplication, expect, type Page, test } from '@playwright/test'
import { createGitFixture, launchArchadia, stubOpenDialog } from './fixtures'

async function openRegisteredWorkspace(
  window: Page,
  application: ElectronApplication,
  fixturePath: string,
) {
  await stubOpenDialog(application, [{ filePaths: [fixturePath] }])
  await window.getByRole('button', { name: /Register Local Clone/ }).click()
  const dialog = window.getByRole('dialog', { name: 'Register Local Git Clone' })
  await dialog.getByRole('button', { name: /Browse/ }).click()
  await expect(dialog.getByLabel('Repository path')).toHaveValue(fixturePath)
  await dialog.getByRole('button', { name: 'Add Workspace' }).click()
  await expect(dialog).toHaveCount(0)
  await window.getByRole('button', { name: /^Recent:.*archadia-fixture\/archadia-fixture/ }).click()
  await expect(window.getByText('Renderer FSD')).toBeVisible({ timeout: 15_000 })
}

test('switches between Architecture and Data Flow diagrams with the mode switch', async () => {
  const fixture = createGitFixture()
  const before = fixture.snapshot()
  const archadia = await launchArchadia()

  try {
    const window = await archadia.application.firstWindow()
    await openRegisteredWorkspace(window, archadia.application, fixture.path)

    const modeSwitch = window.getByRole('group', { name: 'Diagram mode' })
    const architectureButton = modeSwitch.getByRole('button', { name: 'Architecture' })
    const dataFlowButton = modeSwitch.getByRole('button', { name: 'Data Flow' })
    await expect(architectureButton).toHaveAttribute('aria-pressed', 'true')
    await expect(window.getByTestId('arch-node-ael_runner')).toBeVisible()

    await dataFlowButton.click()
    await expect(dataFlowButton).toHaveAttribute('aria-pressed', 'true')
    await expect(window.getByTestId('arch-node-renderer_fsd')).toBeVisible()
    await expect(window.getByTestId('arch-node-ael_runner')).toHaveCount(0)
    await expect(
      window
        .locator('[data-testid="rf__edge-renderer_fsd->orpc_bridge"] path.react-flow__edge-path')
        .first(),
    ).toBeVisible()

    await architectureButton.click()
    await expect(architectureButton).toHaveAttribute('aria-pressed', 'true')
    await expect(window.getByTestId('arch-node-ael_runner')).toBeVisible()

    expect(fixture.snapshot()).toEqual(before)
  } finally {
    await archadia.close()
    fixture.dispose()
  }
})

test('shows the Data Flow empty state when the AEL Spec has no Flow and can switch back', async () => {
  const fixture = createGitFixture({ omitFlows: true })
  const before = fixture.snapshot()
  const archadia = await launchArchadia()

  try {
    const window = await archadia.application.firstWindow()
    await openRegisteredWorkspace(window, archadia.application, fixture.path)

    await window
      .getByRole('group', { name: 'Diagram mode' })
      .getByRole('button', { name: 'Data Flow' })
      .click()

    const emptyState = window.getByTestId('architecture-canvas-empty-state')
    await expect(emptyState).toContainText('Flow が定義されていません')
    await emptyState.getByRole('button', { name: 'Architecture モードに切り替え' }).click()

    await expect(window.getByTestId('arch-node-renderer_fsd')).toBeVisible()
    await expect(window.getByTestId('arch-node-ael_runner')).toBeVisible()

    expect(fixture.snapshot()).toEqual(before)
  } finally {
    await archadia.close()
    fixture.dispose()
  }
})
