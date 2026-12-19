import { expect, test } from '@playwright/test'
import { createGitFixture, launchArchadia, stubOpenDialog } from './fixtures'

const adrWithDiagrams = `---
status: accepted
date: 2026-12-19
---

# Diagrams in ADR

## Context

ADRs include sequence and other Mermaid diagrams.

## Decision

Render supported sequence diagrams as custom SVG and fall back to Mermaid.js otherwise.

## Consequences

### Positive

- Diagrams stay readable in light and dark themes.

### Trade-offs

- Mermaid.js adds bundle size.

\`\`\`mermaid
sequenceDiagram
    participant W as Watcher
    participant U as UtilityProcess
    W->>U: .ael/** 変更 (デバウンス後)
    U-->>W: 完了
\`\`\`

\`\`\`mermaid
sequenceDiagram
    participant W as Watcher
    participant U as UtilityProcess
    alt 検証成功
        W->>U: save
    else 検証失敗
        U->>W: error
    end
\`\`\`
`

test('renders supported sequence diagrams with SVG and unsupported syntax with Mermaid.js', async () => {
  const fixture = createGitFixture({
    files: { 'docs/adr/0001-diagrams.md': adrWithDiagrams },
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
    await window.getByRole('button', { name: /^ADRs/ }).click()
    const drawer = window.getByRole('region', { name: 'ADRs drawer' })
    await drawer.getByRole('button', { name: 'Open ADR-0001: Diagrams in ADR' }).click()

    const detail = window.getByRole('dialog', { name: 'ADR-0001 detail' })
    await expect(detail).toBeVisible()
    await expect(detail.getByTestId('adr-diagram-0')).toHaveAttribute(
      'data-renderer',
      'sequence-svg',
    )
    await expect(
      detail.getByTestId('adr-diagram-0').getByTestId('sequence-diagram-svg'),
    ).toBeVisible()
    await expect(
      detail.getByTestId('sequence-diagram-svg').getByText('.ael/** 変更 (デバウンス後)'),
    ).toBeVisible()

    await expect(detail.getByTestId('adr-diagram-1')).toHaveAttribute('data-renderer', 'mermaid')
    await expect(
      detail.getByTestId('adr-diagram-1').locator('[data-testid="mermaid-diagram"] svg'),
    ).toBeVisible({ timeout: 15_000 })

    expect(fixture.snapshot()).toEqual(before)
  } finally {
    await archadia.close()
    fixture.dispose()
  }
})
