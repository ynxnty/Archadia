import { expect, test } from '@playwright/test'
import {
  createGitFixture,
  defaultGitHubFixture,
  launchArchadia,
  startGitHubMock,
  stubOpenDialog,
} from './fixtures'

const rendererAdr = `---
status: accepted
date: 2026-12-19
components: [renderer_fsd]
---

# Renderer decision linked by component

## Context

The PR changes renderer files covered by renderer_fsd.

## Decision

Keep the renderer deterministic.

## Consequences

### Positive

- Links are traceable.
`

const bodyAdr = `---
status: accepted
date: 2026-12-19
components: []
---

# Body referenced decision

## Context

This ADR is only mentioned in text.

## Decision

Reference ADRs explicitly.

## Consequences

### Positive

- No accidental links.
`

async function setupWorkspace() {
  const mock = await startGitHubMock({
    fixture: {
      pulls: defaultGitHubFixture.pulls.map((pull) => ({
        ...pull,
        body: 'Closes #1. Also references ADR-0002 and docs/adr/0002-body-referenced.md.',
      })),
      issues: defaultGitHubFixture.issues.map((issue) => ({
        ...issue,
        body: `${issue.body} Follows ADR-0002.`,
      })),
    },
  })
  const fixture = createGitFixture({
    files: {
      'docs/adr/0001-record-architecture-decisions.md': rendererAdr,
      'docs/adr/0002-body-referenced.md': bodyAdr,
    },
  })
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

  return {
    mock,
    fixture,
    before,
    archadia,
    window,
    cleanup: async () => {
      await archadia.close()
      await mock.close()
      fixture.dispose()
    },
  }
}

test('navigates from PR detail to ADR to diagram node with route-aware links', async () => {
  const { window, fixture, before, cleanup } = await setupWorkspace()
  try {
    const prsDrawer = window.getByRole('region', { name: 'PRs drawer' })
    await prsDrawer.getByRole('button', { name: 'Open PR #2: Render architecture nodes' }).click()
    const prDetail = window.getByRole('dialog', { name: 'PR #2 detail' })
    await expect(prDetail).toBeVisible()

    const linkedAdrs = prDetail.getByTestId('pr-linked-adrs')
    await expect(linkedAdrs.getByTestId('pr-adr-link-ADR-0001')).toBeVisible()
    await expect(linkedAdrs.getByTestId('pr-adr-link-ADR-0001')).toContainText('Via Component')
    await expect(linkedAdrs.getByTestId('pr-adr-link-ADR-0002')).toBeVisible()
    await expect(linkedAdrs.getByTestId('pr-adr-link-ADR-0002')).toContainText('Referenced in body')
    await expect(prDetail.getByTestId('pr-closing-issues')).toContainText('Issue #1')

    await linkedAdrs.getByTestId('pr-adr-link-open-ADR-0001').click()
    await expect(prDetail).toHaveCount(0)
    const adrDetail = window.getByRole('dialog', { name: 'ADR-0001 detail' })
    await expect(adrDetail).toBeVisible()
    await expect(adrDetail).toContainText('Renderer decision linked by component')
    await expect(window).toHaveURL(/entity=adr/)
    await expect(window).toHaveURL(/id=ADR-0001/)
    await expect(adrDetail.getByTestId('adr-linked-prs')).toContainText('PR #2')

    await adrDetail.getByTestId('adr-detail-component-renderer_fsd').click()
    await expect(adrDetail).toHaveCount(0)
    const rendererNode = window.getByTestId('arch-node-renderer_fsd')
    await expect(rendererNode).toHaveAttribute('data-visual-state', 'selected')
    await expect(window.getByTestId('component-inspector')).toBeVisible()
    await expect(window).toHaveURL(/entity=component/)
    await expect(window).toHaveURL(/id=renderer_fsd/)

    // Navigate back to the body-only ADR and follow its linked PR.
    await window.getByRole('button', { name: /^ADRs/ }).click()
    const adrsDrawer = window.getByRole('region', { name: 'ADRs drawer' })
    await adrsDrawer
      .getByRole('button', { name: 'Open ADR-0002: Body referenced decision' })
      .click()
    const bodyAdrDetail = window.getByRole('dialog', { name: 'ADR-0002 detail' })
    await expect(bodyAdrDetail).toBeVisible()
    await bodyAdrDetail.getByTestId('adr-linked-pr-2').click()
    await expect(window.getByRole('dialog', { name: 'PR #2 detail' })).toBeVisible()

    // PR detail can also navigate to its closing Issue, and Issue detail to ADR and Component.
    const prDetailAgain = window.getByRole('dialog', { name: 'PR #2 detail' })
    await prDetailAgain.getByTestId('closing-issue-1').click()
    const issueDetail = window.getByRole('dialog', { name: 'Issue #1 detail' })
    await expect(issueDetail).toBeVisible()
    await expect(issueDetail.getByTestId('issue-linked-adrs')).toContainText('ADR-0002')
    await issueDetail.getByTestId('closing-pr-2').click()
    await expect(window.getByRole('dialog', { name: 'PR #2 detail' })).toBeVisible()

    expect(fixture.snapshot()).toEqual(before)
  } finally {
    await cleanup()
  }
})

test('Split-Pane IDE link navigation opens linked ADR and Component details', async () => {
  const { window, fixture, before, cleanup } = await setupWorkspace()
  try {
    await window.getByRole('button', { name: 'Split-Pane IDE' }).click()
    const explorer = window.getByRole('complementary', { name: 'Workspace Explorer' })
    await explorer.getByTestId('ide-tree-pr-2').click()
    await expect(window.getByTestId('ide-pr-detail')).toBeVisible()
    const prDetail = window.getByTestId('ide-pr-detail')
    await expect(prDetail.getByTestId('ide-pr-adr-link-ADR-0001')).toContainText('Via Component')
    await expect(prDetail.getByTestId('ide-pr-adr-link-ADR-0002')).toContainText(
      'Referenced in body',
    )
    await prDetail.getByTestId('ide-pr-adr-link-open-ADR-0002').click()
    await expect(window.getByTestId('ide-adr-detail')).toContainText('Body referenced decision')
    await expect(window).toHaveURL(/entity=adr/)
    await expect(window).toHaveURL(/id=ADR-0002/)

    await explorer.getByTestId('ide-tree-adr-ADR-0001').click()
    await expect(window.getByTestId('ide-adr-detail')).toContainText(
      'Renderer decision linked by component',
    )
    await window.getByTestId('ide-adr-component-renderer_fsd').click()
    await expect(window.getByTestId('ide-component-detail')).toContainText('Renderer FSD')
    await expect(window.getByTestId('arch-node-renderer_fsd')).toHaveAttribute(
      'data-visual-state',
      'selected',
    )

    expect(fixture.snapshot()).toEqual(before)
  } finally {
    await cleanup()
  }
})
