import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, type Page, test } from '@playwright/test'
import { createGitFixture, launchArchadia, stubOpenDialog } from './fixtures'

async function registerAndOpenFixture(
  archadia: Awaited<ReturnType<typeof launchArchadia>>,
  fixturePath: string,
): Promise<Page> {
  const window = await archadia.application.firstWindow()
  await stubOpenDialog(archadia.application, [{ filePaths: [fixturePath] }])
  await window.getByRole('button', { name: /Register Local Clone/ }).click()
  const dialog = window.getByRole('dialog', { name: 'Register Local Git Clone' })
  await dialog.getByRole('button', { name: /Browse/ }).click()
  await expect(dialog.getByLabel('Repository path')).toHaveValue(fixturePath)
  await dialog.getByRole('button', { name: 'Add Workspace' }).click()
  await expect(dialog).toHaveCount(0)
  await window.getByRole('button', { name: /^Recent:.*archadia-fixture\/archadia-fixture/ }).click()
  await expect(window.getByText('Renderer FSD')).toBeVisible({ timeout: 15_000 })
  return window
}

async function dragFrom(
  window: Page,
  point: { x: number; y: number },
  delta: { x: number; y: number },
): Promise<void> {
  await window.mouse.move(point.x, point.y)
  await window.mouse.down()
  await window.mouse.move(point.x + delta.x, point.y + delta.y, { steps: 8 })
  await window.mouse.up()
}

async function viewportTransform(window: Page): Promise<string> {
  return window
    .locator('.react-flow__viewport')
    .evaluate((element) => (element as HTMLElement).style.transform)
}

function withParentedComponents(): string {
  const systemKPath = join(__dirname, '..', '.ael', 'system.k')
  return readFileSync(systemKPath, 'utf8')
    .replace(
      'ael.Component("keychain_vault") {\n',
      'ael.Component("keychain_vault") {\n    parent = ref.component("main_process")\n',
    )
    .replace(
      'ael.Component("sqlite_drizzle") {\n',
      'ael.Component("sqlite_drizzle") {\n    parent = ref.component("main_process")\n',
    )
}

function findGapPoint(
  group: { x: number; y: number; width: number; height: number },
  children: Array<{ x: number; y: number; width: number; height: number }>,
): { x: number; y: number } {
  const [first, second] = children
  if (!first || !second) {
    throw new Error('Expected two child bounding boxes')
  }
  const [left, right] = first.x <= second.x ? [first, second] : [second, first]
  const x = (left.x + left.width + right.x) / 2
  const y = left.y + left.height / 2
  if (
    x <= group.x + 8 ||
    x >= group.x + group.width - 8 ||
    y <= group.y + 40 ||
    y >= group.y + group.height - 8
  ) {
    throw new Error('Could not find an interior gap point between the children')
  }
  return { x, y }
}

test('pans the canvas when dragging on a node card without the modifier and keeps the node still', async () => {
  const fixture = createGitFixture()
  const before = fixture.snapshot()
  const archadia = await launchArchadia()

  try {
    const window = await registerAndOpenFixture(archadia, fixture.path)
    const node = window.getByTestId('rf__node-renderer_fsd')
    const card = window.getByTestId('arch-node-renderer_fsd').getByRole('button')
    const initialNodeTransform = await node.evaluate(
      (element) => (element as HTMLElement).style.transform,
    )
    const initialViewportTransform = await viewportTransform(window)

    await expect
      .poll(() => card.evaluate((element) => getComputedStyle(element).cursor))
      .toBe('pointer')
    await window.keyboard.down('Alt')
    await expect
      .poll(() => card.evaluate((element) => getComputedStyle(element).cursor))
      .toBe('grab')
    await window.keyboard.up('Alt')
    await expect
      .poll(() => card.evaluate((element) => getComputedStyle(element).cursor))
      .toBe('pointer')

    const box = await node.boundingBox()
    if (!box) {
      throw new Error('Node bounding box is unavailable')
    }
    await dragFrom(
      window,
      { x: box.x + box.width / 2, y: box.y + box.height / 2 },
      { x: 120, y: 80 },
    )

    const finalNodeTransform = await node.evaluate(
      (element) => (element as HTMLElement).style.transform,
    )
    expect(finalNodeTransform).toBe(initialNodeTransform)
    await expect.poll(() => viewportTransform(window)).not.toBe(initialViewportTransform)
    await expect(window.getByTestId('component-inspector')).toHaveCount(0)
    expect(fixture.snapshot()).toEqual(before)
  } finally {
    await archadia.close()
    fixture.dispose()
  }
})

test('only allows dragging a parent group by its visible header and border', async () => {
  const fixture = createGitFixture({ files: { '.ael/system.k': withParentedComponents() } })
  const archadia = await launchArchadia()

  try {
    const window = await registerAndOpenFixture(archadia, fixture.path)
    const group = window.getByTestId('rf__node-main_process')
    const childA = window.getByTestId('rf__node-keychain_vault')
    const childB = window.getByTestId('rf__node-sqlite_drizzle')
    const header = window.getByTestId('arch-group-header-main_process')
    const borderTop = window.getByTestId('arch-group-border-main_process-top')

    const groupBox = await group.boundingBox()
    const childABox = await childA.boundingBox()
    const childBBox = await childB.boundingBox()
    if (!groupBox || !childABox || !childBBox) {
      throw new Error('Parent group bounding boxes are unavailable')
    }
    const gapPoint = findGapPoint(groupBox, [childABox, childBBox])

    const initialGroupTransform = await group.evaluate(
      (element) => (element as HTMLElement).style.transform,
    )
    const initialViewportTransform = await viewportTransform(window)

    await expect
      .poll(async () => (await header.evaluate((el) => getComputedStyle(el).cursor)) ?? '')
      .toBe('pointer')
    await expect
      .poll(async () => (await borderTop.evaluate((el) => getComputedStyle(el).cursor)) ?? '')
      .toBe('pointer')
    await expect
      .poll(() =>
        window.evaluate(
          ({ x, y }) => getComputedStyle(document.elementFromPoint(x, y) ?? document.body).cursor,
          gapPoint,
        ),
      )
      .toBe('grab')

    await window.keyboard.down('Alt')
    await expect
      .poll(async () => (await header.evaluate((el) => getComputedStyle(el).cursor)) ?? '')
      .toBe('grab')
    await expect
      .poll(async () => (await borderTop.evaluate((el) => getComputedStyle(el).cursor)) ?? '')
      .toBe('grab')

    // The invisible area between the children pans the canvas even with the drag modifier held.
    await dragFrom(window, gapPoint, { x: 100, y: 70 })
    expect(await group.evaluate((element) => (element as HTMLElement).style.transform)).toBe(
      initialGroupTransform,
    )
    await expect.poll(() => viewportTransform(window)).not.toBe(initialViewportTransform)

    // The visible header still moves the parent group while the modifier is held.
    const headerBox = await header.boundingBox()
    if (!headerBox) {
      throw new Error('Parent group header bounding box is unavailable')
    }
    await dragFrom(
      window,
      { x: headerBox.x + headerBox.width / 2, y: headerBox.y + headerBox.height / 2 },
      { x: 70, y: 50 },
    )
    await window.keyboard.up('Alt')

    await expect
      .poll(() => group.evaluate((element) => (element as HTMLElement).style.transform))
      .not.toBe(initialGroupTransform)
    await window.waitForTimeout(500)
    await window.getByRole('button', { name: 'Reset Node Positions' }).click()
    await expect
      .poll(() => group.evaluate((element) => (element as HTMLElement).style.transform))
      .toBe(initialGroupTransform)

    await header.click()
    const inspector = window.getByTestId('component-inspector')
    await expect(inspector).toBeVisible()
    await expect(inspector.getByText('Main Process')).toBeVisible()
  } finally {
    await archadia.close()
    fixture.dispose()
  }
})
