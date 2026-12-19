import { expect, test } from '@playwright/test'
import { createGitFixture, launchArchadia, startGitHubMock, stubOpenDialog } from './fixtures'

const paletteShortcut = process.platform === 'darwin' ? 'Meta+K' : 'Control+K'

async function openWorkspaceWithGitHub() {
  const mock = await startGitHubMock()
  const fixture = createGitFixture()
  const before = fixture.snapshot()
  const archadia = await launchArchadia({ env: mock.env() })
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

  await window.getByRole('button', { name: /^Recent:.*archadia-fixture\/archadia-fixture/ }).click()
  await expect(window.getByTestId('arch-node-renderer_fsd')).toBeVisible({ timeout: 15_000 })

  await window.getByRole('button', { name: /^PRs/ }).click()
  const prsDrawer = window.getByRole('region', { name: 'PRs drawer' })
  await prsDrawer.getByRole('button', { name: 'Refresh GitHub items' }).click()
  await expect(
    prsDrawer.getByRole('button', { name: 'Open PR #2: Render architecture nodes' }),
  ).toBeVisible()
  await window.getByRole('button', { name: /^PRs/ }).click()

  return {
    window,
    fixture,
    before,
    cleanup: async () => {
      await archadia.close()
      await mock.close()
      fixture.dispose()
    },
  }
}

test('selects a PR Impact Overlay and switches views from the ⌘K command palette using only the keyboard', async () => {
  const { window, fixture, before, cleanup } = await openWorkspaceWithGitHub()
  try {
    const trigger = window.getByTestId('pr-impact-dropdown-trigger')
    await expect(trigger).toContainText('Impact: None')

    await window.keyboard.press(paletteShortcut)
    const palette = window.getByRole('dialog', { name: 'Command palette' })
    await expect(palette).toBeVisible()
    const input = palette.getByRole('combobox', { name: 'Command palette search' })
    await expect(input).toBeFocused()

    await input.fill('impact')
    const overlayOption = palette.getByRole('option', {
      name: /PR Impact Overlay: PR #2 Render architecture nodes/,
    })
    await expect(overlayOption).toBeVisible()
    await window.keyboard.press('Enter')

    await expect(palette).toHaveCount(0)
    await expect(trigger).toContainText('PR #2: Render architecture nodes')
    await expect(window.getByTestId('pr-impact-overlay-badge')).toContainText('PR #2 Overlay')
    await expect(window.getByTestId('arch-node-renderer_fsd')).toHaveAttribute(
      'data-impacted',
      'true',
    )

    // Arrow keys move the highlighted option, and Enter runs the view switch command.
    await window.keyboard.press(paletteShortcut)
    await expect(palette).toBeVisible()
    await input.fill('switch')
    await expect(palette.getByRole('option')).toHaveCount(2)
    await expect(input).toHaveAttribute('aria-activedescendant', 'command-palette-option-0')
    await window.keyboard.press('ArrowDown')
    await expect(input).toHaveAttribute('aria-activedescendant', 'command-palette-option-1')
    await window.keyboard.press('Enter')
    await expect(palette).toHaveCount(0)
    await expect(window.getByRole('region', { name: 'Split-Pane IDE' })).toBeVisible()

    // Switch back to Spatial Canvas and confirm search results from the offline FTS5 index.
    await window.keyboard.press(paletteShortcut)
    await input.fill('spatial')
    await window.keyboard.press('Enter')
    await expect(window.getByRole('region', { name: 'Spatial Canvas' })).toBeVisible()

    await window.keyboard.press(paletteShortcut)
    await input.fill('Record architecture')
    const adrResult = palette.getByRole('option', {
      name: /ADR-0001 :: Record architecture decisions/,
    })
    await expect(adrResult).toBeVisible({ timeout: 10_000 })
    await window.keyboard.press('Enter')
    await expect(window.getByRole('dialog', { name: 'ADR-0001 detail' })).toBeVisible()

    // Escape closes the palette without performing an action.
    await window.keyboard.press('Escape')
    await window.keyboard.press(paletteShortcut)
    await expect(palette).toBeVisible()
    await window.keyboard.press('Escape')
    await expect(palette).toHaveCount(0)

    // Command palette can return to the home screen.
    await window.keyboard.press(paletteShortcut)
    await window.getByRole('combobox', { name: 'Command palette search' }).fill('home')
    await window.keyboard.press('Enter')
    await expect(window.getByRole('heading', { name: 'Archadia' })).toBeVisible()

    expect(fixture.snapshot()).toEqual(before)
  } finally {
    await cleanup()
  }
})
