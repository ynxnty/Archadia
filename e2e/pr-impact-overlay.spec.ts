import { expect, test } from '@playwright/test'
import {
  createGitFixture,
  defaultGitHubFixture,
  launchArchadia,
  startGitHubMock,
  stubOpenDialog,
} from './fixtures'

test('selecting a PR in the impact dropdown highlights components and edges', async () => {
  const mock = await startGitHubMock({
    fixture: {
      pulls: defaultGitHubFixture.pulls.map((pull) => ({ ...pull, changed_files: 3 })),
      pullFiles: {
        2: [
          ...(defaultGitHubFixture.pullFiles[2] ?? []),
          {
            filename: 'src/shared-contracts/domain/index.ts',
            status: 'modified',
            additions: 4,
            deletions: 1,
            changes: 5,
          },
          {
            filename: 'README.md',
            status: 'modified',
            additions: 2,
            deletions: 1,
            changes: 3,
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

    await window.getByRole('button', { name: /^PRs/ }).click()
    const prsDrawer = window.getByRole('region', { name: 'PRs drawer' })
    await prsDrawer.getByRole('button', { name: 'Refresh GitHub items' }).click()
    await expect(
      prsDrawer.getByRole('button', { name: 'Open PR #2: Render architecture nodes' }),
    ).toBeVisible()
    await window.getByRole('button', { name: /^PRs/ }).click()

    const trigger = window.getByTestId('pr-impact-dropdown-trigger')
    await expect(trigger).toContainText('Impact: None')
    await trigger.click()
    await window.getByTestId('pr-impact-option-2').click()
    await expect(trigger).toContainText('PR #2: Render architecture nodes')
    await expect(window.getByTestId('pr-impact-overlay-badge')).toContainText('PR #2 Overlay')

    const rendererNode = window.getByTestId('arch-node-renderer_fsd')
    const bridgeNode = window.getByTestId('arch-node-orpc_bridge')
    const mainNode = window.getByTestId('arch-node-main_process')
    await expect(rendererNode).toHaveAttribute('data-impacted', 'true')
    await expect(bridgeNode).toHaveAttribute('data-impacted', 'true')
    await expect(mainNode).toHaveAttribute('data-impacted', 'false')
    await expect(window.getByTestId('arch-node-impact-delta-renderer_fsd')).toContainText('+15 -3')

    const impactedEdge = window.locator(
      '[data-testid="rf__edge-renderer_fsd->orpc_bridge"] path.react-flow__edge-path',
    )
    await expect(impactedEdge.first()).toHaveAttribute('data-impacted', 'true')
    const otherEdge = window.locator(
      '[data-testid="rf__edge-orpc_bridge->main_process"] path.react-flow__edge-path',
    )
    await expect(otherEdge.first()).toHaveAttribute('data-impacted', 'false')
    await expect(window.getByTestId('impact-particle-renderer_fsd->orpc_bridge')).toBeVisible()

    await rendererNode.click()
    const inspector = window.getByTestId('component-inspector')
    await expect(inspector).toBeVisible()
    await expect(inspector.getByTestId('component-inspector-active-pr')).toContainText(
      'PR #2 Touched Files',
    )
    await expect(
      inspector.getByTestId('component-inspector-pr-file-src/renderer/app/index.tsx'),
    ).toContainText('+15 -3')
    await expect(inspector.getByTestId('component-inspector-unmapped')).toContainText('README.md')
    await expect(inspector.getByTestId('component-inspector-linked-pr-2')).toContainText('PR #2')

    await window
      .getByRole('group', { name: 'Diagram mode' })
      .getByRole('button', { name: 'Data Flow' })
      .click()
    await expect(window.getByTestId('arch-node-renderer_fsd')).toHaveAttribute(
      'data-impacted',
      'true',
    )
    await expect(
      window
        .locator('[data-testid="rf__edge-renderer_fsd->orpc_bridge"] path.react-flow__edge-path')
        .first(),
    ).toHaveAttribute('data-impacted', 'true')

    await trigger.click()
    await window.getByTestId('pr-impact-option-none').click()
    await expect(window.getByTestId('arch-node-renderer_fsd')).toHaveAttribute(
      'data-impacted',
      'false',
    )
    await expect(
      window
        .locator('[data-testid="rf__edge-renderer_fsd->orpc_bridge"] path.react-flow__edge-path')
        .first(),
    ).toHaveAttribute('data-impacted', 'false')
    await expect(window.getByTestId('impact-particle-renderer_fsd->orpc_bridge')).toHaveCount(0)

    expect(fixture.snapshot()).toEqual(before)
  } finally {
    await archadia.close()
    await mock.close()
    fixture.dispose()
  }
})
