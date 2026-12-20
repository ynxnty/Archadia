import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from '@playwright/test'
import { createGitFixture, launchArchadia, stubOpenDialog } from './fixtures'

function normalizePath(value: string | null): string {
  return (value ?? '').replace(/-?\d+(?:\.\d+)?/g, (number) => String(Math.round(Number(number))))
}

test('persists a dragged node position across restarts, reroutes its edges, and resets to auto layout', async () => {
  const fixture = createGitFixture()
  const before = fixture.snapshot()
  const userDataDir = mkdtempSync(join(tmpdir(), 'archadia-node-drag-e2e-'))
  let archadia = await launchArchadia({ userDataDir })

  try {
    let window = await archadia.application.firstWindow()

    await stubOpenDialog(archadia.application, [{ filePaths: [fixture.path] }])
    await window.getByRole('button', { name: /Register Local Clone/ }).click()
    const dialog = window.getByRole('dialog', { name: 'Register Local Git Clone' })
    await dialog.getByRole('button', { name: /Browse/ }).click()
    await expect(dialog.getByLabel('Repository path')).toHaveValue(fixture.path)
    await dialog.getByRole('button', { name: 'Add Workspace' }).click()
    await expect(dialog).toHaveCount(0)

    const openWorkspace = async () => {
      await window
        .getByRole('button', { name: /^Recent:.*archadia-fixture\/archadia-fixture/ })
        .click()
      await expect(window.getByText('Renderer FSD')).toBeVisible({ timeout: 15_000 })
    }

    await openWorkspace()

    const node = window.getByTestId('rf__node-renderer_fsd')
    const edgePath = window.locator(
      '[data-testid="rf__edge-renderer_fsd->orpc_bridge"] path.react-flow__edge-path',
    )
    const initialTransform = await node.evaluate(
      (element) => (element as HTMLElement).style.transform,
    )
    const initialPath = await edgePath.getAttribute('d')

    const box = await node.boundingBox()
    if (!box) {
      throw new Error('Node bounding box is unavailable')
    }
    await window.keyboard.down('Alt')
    await window.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await window.mouse.down()
    await window.mouse.move(box.x + box.width / 2 + 140, box.y + box.height / 2 + 90, {
      steps: 8,
    })
    await window.mouse.up()
    await window.keyboard.up('Alt')

    await expect
      .poll(() => node.evaluate((element) => (element as HTMLElement).style.transform))
      .not.toBe(initialTransform)
    await expect.poll(() => edgePath.getAttribute('d')).not.toBe(initialPath)

    // Wait for the drag-stop mutation to commit the rounded position before restarting.
    await window.waitForTimeout(500)
    const persistedTransform = await node.evaluate(
      (element) => (element as HTMLElement).style.transform,
    )

    await archadia.close()
    archadia = await launchArchadia({ userDataDir })
    window = await archadia.application.firstWindow()
    await openWorkspace()

    const reloadedNode = window.getByTestId('rf__node-renderer_fsd')
    const reloadedEdgePath = window.locator(
      '[data-testid="rf__edge-renderer_fsd->orpc_bridge"] path.react-flow__edge-path',
    )
    await expect
      .poll(() => reloadedNode.evaluate((element) => (element as HTMLElement).style.transform))
      .toBe(persistedTransform)
    await expect.poll(() => reloadedEdgePath.getAttribute('d')).not.toBe(initialPath)

    await window.getByRole('button', { name: 'Reset Node Positions' }).click()
    await expect
      .poll(() => reloadedNode.evaluate((element) => (element as HTMLElement).style.transform))
      .toBe(initialTransform)
    await expect
      .poll(async () => normalizePath(await reloadedEdgePath.getAttribute('d')))
      .toBe(normalizePath(initialPath))

    expect(fixture.snapshot()).toEqual(before)
  } finally {
    await archadia.close()
    fixture.dispose()
    rmSync(userDataDir, { recursive: true, force: true })
  }
})
