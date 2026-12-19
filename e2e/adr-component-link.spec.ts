import { expect, test } from '@playwright/test'
import { createGitFixture, launchArchadia, stubOpenDialog } from './fixtures'

const adrWithComponentLinks = `---
status: accepted
date: 2026-12-19
components: [renderer_fsd, missing_component]
---

# Link ADR to components

## Context

ADRs declare the Components they govern through frontmatter.

## Decision

Use the explicit frontmatter component links.

## Consequences

### Positive

- Navigation from an ADR to a Component is deterministic.

### Trade-offs

- Unknown component ids need a warning.
`

test('warns on unknown component ids and navigates from an ADR to a diagram node', async () => {
  const fixture = createGitFixture({
    files: { 'docs/adr/0001-record-architecture-decisions.md': adrWithComponentLinks },
  })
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
    await expect(window.getByTestId('arch-node-renderer_fsd')).toBeVisible({ timeout: 15_000 })

    await window.getByRole('button', { name: /^ADRs/ }).click()
    const drawer = window.getByRole('region', { name: 'ADRs drawer' })
    const listWarning = drawer.getByTestId('adr-list-component-warning-ADR-0001')
    await expect(listWarning).toContainText('missing_component')
    await drawer.getByRole('button', { name: 'Open ADR-0001: Link ADR to components' }).click()

    const detail = window.getByRole('dialog', { name: 'ADR-0001 detail' })
    await expect(detail).toBeVisible()
    await expect(detail.getByTestId('adr-detail-component-warning')).toContainText(
      'missing_component',
    )
    const unknownComponent = detail.getByTestId('adr-detail-component-missing_component')
    await expect(unknownComponent).toHaveAttribute('data-unknown', 'true')

    const linkedComponent = detail.getByTestId('adr-detail-component-renderer_fsd')
    await expect(linkedComponent).toContainText('Renderer FSD')
    await expect(linkedComponent).toContainText('renderer_fsd')
    await linkedComponent.click()

    await expect(detail).toHaveCount(0)
    const rendererNode = window.getByTestId('arch-node-renderer_fsd')
    await expect(rendererNode).toHaveAttribute('data-visual-state', 'selected')
    const inspector = window.getByTestId('component-inspector')
    await expect(inspector).toBeVisible()
    await expect(inspector.getByText('Renderer FSD')).toBeVisible()

    const linkedAdr = inspector.getByTestId('component-inspector-linked-adr-ADR-0001')
    await expect(linkedAdr).toContainText('Link ADR to components')
    await linkedAdr.click()
    await expect(window.getByRole('dialog', { name: 'ADR-0001 detail' })).toBeVisible()

    expect(fixture.snapshot()).toEqual(before)
  } finally {
    await archadia.close()
    fixture.dispose()
  }
})
