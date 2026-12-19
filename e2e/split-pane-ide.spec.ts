import { expect, test } from '@playwright/test'
import { createGitFixture, launchArchadia, startGitHubMock, stubOpenDialog } from './fixtures'

const longPath =
  'src/renderer/widgets/split-pane-ide/ui/components/very-long-component-file-name-for-overflow-checking.tsx'

test('shows the Split-Pane IDE explorer, detail viewer, split presets, collapse, and independent viewports', async () => {
  const mock = await startGitHubMock({
    fixture: {
      pullFiles: {
        2: [
          {
            filename: longPath,
            status: 'modified',
            additions: 15,
            deletions: 3,
            changes: 18,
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
    await expect(window.getByTestId('arch-node-renderer_fsd')).toBeVisible({ timeout: 15_000 })

    // Spatial Canvas: zoom in and remember its own viewport.
    const spatialZoomBefore = await window.getByTestId('canvas-zoom-percent').textContent()
    await window.getByRole('button', { name: 'Zoom In' }).click()
    await expect
      .poll(async () => window.getByTestId('canvas-zoom-percent').textContent())
      .not.toBe(spatialZoomBefore)
    await window.waitForTimeout(300)
    const spatialZoom = await window.getByTestId('canvas-zoom-percent').textContent()

    // Fill GitHub cache so PRs and Issues appear in the explorer.
    await window.getByRole('button', { name: /^PRs/ }).click()
    const prsDrawer = window.getByRole('region', { name: 'PRs drawer' })
    await prsDrawer.getByRole('button', { name: 'Refresh GitHub items' }).click()
    await expect(
      prsDrawer.getByRole('button', { name: 'Open PR #2: Render architecture nodes' }),
    ).toBeVisible()
    await window.getByRole('button', { name: /^PRs/ }).click()

    await window.getByRole('button', { name: 'Split-Pane IDE' }).click()
    await expect(window.getByRole('region', { name: 'Split-Pane IDE' })).toBeVisible()
    const explorer = window.getByRole('complementary', { name: 'Workspace Explorer' })
    await expect(explorer).toBeVisible()
    await expect(explorer.getByRole('button', { name: /Components \(\.ael\/\)/ })).toBeVisible()
    await expect(explorer.getByRole('button', { name: /ADRs \(docs\/adr\/\)/ })).toBeVisible()
    await expect(explorer.getByRole('button', { name: /Pull Requests/ })).toBeVisible()
    await expect(explorer.getByRole('button', { name: /^Issues/ })).toBeVisible()

    // Diagram and detail viewer are both visible with a component detail selected by default.
    await expect(window.getByTestId('ide-graph-pane')).toBeVisible()
    await expect(window.getByTestId('ide-component-detail')).toBeVisible()

    // Tree selection opens ADR, PR, Issue details.
    await explorer.getByTestId('ide-tree-adr-ADR-0001').click()
    await expect(window.getByTestId('ide-adr-detail')).toContainText(
      'Record architecture decisions',
    )

    await explorer.getByTestId('ide-tree-pr-2').click()
    await expect(window.getByTestId('ide-pr-detail')).toContainText('Render architecture nodes')
    await expect(window.getByTestId(`ide-pr-changed-file-${longPath}`)).toBeVisible()
    await expect(window.getByTestId('ide-pr-impact-overlay-badge')).toBeVisible()
    const detailViewer = window.getByTestId('ide-detail-viewer')
    const overflow = await detailViewer.evaluate(
      (element) => element.scrollWidth - element.clientWidth,
    )
    expect(overflow).toBeLessThanOrEqual(1)

    await explorer.getByTestId('ide-tree-issue-1').click()
    await expect(window.getByTestId('ide-issue-detail')).toContainText('Show architecture canvas')

    // Split presets update the diagram pane height.
    const graphPane = window.getByTestId('ide-graph-pane')
    await window.getByRole('button', { name: '30/70' }).click()
    await expect(window.getByRole('button', { name: '30/70' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await window.getByRole('button', { name: '70/30' }).click()
    await expect(window.getByRole('button', { name: '70/30' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    const heightBeforeDrag = (await graphPane.boundingBox())?.height ?? 0
    const divider = window.getByTestId('split-pane-divider')
    const dividerBox = await divider.boundingBox()
    if (dividerBox) {
      await window.mouse.move(dividerBox.x + dividerBox.width / 2, dividerBox.y + 2)
      await window.mouse.down()
      await window.mouse.move(dividerBox.x + dividerBox.width / 2, dividerBox.y + 120, {
        steps: 4,
      })
      await window.mouse.up()
    }
    await expect
      .poll(async () => (await graphPane.boundingBox())?.height ?? 0)
      .not.toBe(heightBeforeDrag)

    // Collapse graph and show it again.
    await window.getByRole('button', { name: 'Collapse graph pane' }).click()
    await expect(window.getByTestId('ide-graph-pane')).toHaveCount(0)
    await window.getByRole('button', { name: /Show Graph/ }).click()
    await expect(window.getByTestId('ide-graph-pane')).toBeVisible()

    // Split-Pane IDE has its own viewport, independent from Spatial Canvas.
    const ideZoomBefore = await window.getByTestId('canvas-zoom-percent').textContent()
    await window.getByRole('button', { name: 'Zoom In' }).click()
    await expect
      .poll(async () => window.getByTestId('canvas-zoom-percent').textContent())
      .not.toBe(ideZoomBefore)
    await window.waitForTimeout(300)
    const ideZoom = await window.getByTestId('canvas-zoom-percent').textContent()

    await window.getByRole('button', { name: 'Spatial Canvas' }).click()
    await expect(window.getByTestId('canvas-zoom-percent')).toHaveText(spatialZoom ?? '')
    await window.getByRole('button', { name: 'Split-Pane IDE' }).click()
    await expect(window.getByTestId('canvas-zoom-percent')).toHaveText(ideZoom ?? '')

    expect(fixture.snapshot()).toEqual(before)
  } finally {
    await archadia.close()
    await mock.close()
    fixture.dispose()
  }
})

test('Split-Pane IDE works without GitHub auth and has no horizontal overflow for long ADR paths', async () => {
  const fixture = createGitFixture()
  const before = fixture.snapshot()
  const archadia = await launchArchadia()

  try {
    const window = await archadia.application.firstWindow()
    await stubOpenDialog(archadia.application, [{ filePaths: [fixture.path] }])
    await window.getByRole('button', { name: /Register Local Clone/ }).click()
    const dialog = window.getByRole('dialog', { name: 'Register Local Git Clone' })
    await dialog.getByRole('button', { name: /Browse/ }).click()
    await dialog.getByRole('button', { name: 'Add Workspace' }).click()
    await expect(dialog).toHaveCount(0)
    await window
      .getByRole('button', { name: /^Recent:.*archadia-fixture\/archadia-fixture/ })
      .click()
    await window.getByRole('button', { name: 'Split-Pane IDE' }).click()
    const explorer = window.getByRole('complementary', { name: 'Workspace Explorer' })
    await explorer.getByTestId('ide-tree-adr-ADR-0001').click()
    await expect(window.getByTestId('ide-adr-detail')).toContainText(
      'Record architecture decisions',
    )
    const detailViewer = window.getByTestId('ide-detail-viewer')
    const overflow = await detailViewer.evaluate(
      (element) => element.scrollWidth - element.clientWidth,
    )
    expect(overflow).toBeLessThanOrEqual(1)

    expect(fixture.snapshot()).toEqual(before)
  } finally {
    await archadia.close()
    fixture.dispose()
  }
})
