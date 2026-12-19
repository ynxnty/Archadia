import { expect, test } from '@playwright/test'
import { createGitFixture, launchArchadia, stubOpenDialog } from './fixtures'

test('updates the ADR drawer and detail modal when an ADR file changes', async () => {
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
    await expect(window.getByTestId('workspace-watcher-status')).toBeVisible()

    await window.getByRole('button', { name: /^ADRs/ }).click()
    const drawer = window.getByRole('region', { name: 'ADRs drawer' })
    await expect(drawer).toBeVisible()
    await expect(drawer.getByText('ADR-0001')).toBeVisible()

    await drawer
      .getByRole('button', { name: 'Open ADR-0001: Record architecture decisions' })
      .click()
    const detail = window.getByRole('dialog', { name: 'ADR-0001 detail' })
    await expect(detail).toBeVisible()
    await expect(detail.getByText('Record architecture decisions')).toBeVisible()
    await expect(detail.getByText('Keep the fixture deterministic and readable.')).toBeVisible()

    fixture.writeFile(
      'docs/adr/0001-record-architecture-decisions.md',
      [
        '---',
        'status: proposed',
        'date: 2026-12-19',
        '---',
        '',
        '# Updated architecture decision',
        '',
        '## Context',
        '',
        'Fresh context from the rewritten ADR.',
        '',
        '## Decision',
        '',
        'Use the updated decision.',
        '',
        '## Consequences',
        '',
        '### Positive',
        '',
        '- Faster feedback.',
        '',
        '### Trade-offs',
        '',
        '- Needs care.',
        '',
      ].join('\n'),
    )

    await expect(detail.getByText('Updated architecture decision')).toBeVisible({
      timeout: 10_000,
    })
    await expect(detail.getByText('Fresh context from the rewritten ADR.')).toBeVisible()
    await expect(detail.getByText('Use the updated decision.')).toBeVisible()
    await expect(detail.getByText('Faster feedback.')).toBeVisible()
    await expect(detail.getByText('Proposed')).toBeVisible()

    await detail.getByRole('button', { name: 'Close ADR detail' }).click()
    await expect(detail).toHaveCount(0)

    await window.getByRole('button', { name: 'Open ADR Directory Settings' }).click()
    const settings = window.getByRole('dialog', { name: 'ADR Directory Settings' })
    await expect(settings).toBeVisible()
    await expect(settings.getByTestId('effective-adr-directory')).toContainText('docs/adr/')
    await settings.getByRole('button', { name: 'Close ADR Directory Settings' }).click()
    await expect(settings).toHaveCount(0)

    expect(fixture.snapshot()).toMatchObject({
      head: before.head,
      status: ' M docs/adr/0001-record-architecture-decisions.md\n',
      staged: '',
    })
  } finally {
    await archadia.close()
    fixture.dispose()
  }
})
