import { join } from 'node:path'
import { expect, test } from '@playwright/test'
import { launchArchadia, stubOpenDialog } from './fixtures'

test('launches the app and shows the main window', async () => {
  const archadia = await launchArchadia()

  try {
    const window = await archadia.application.firstWindow()

    await expect(window).toHaveTitle('Archadia')
    await expect(window.locator('main')).toHaveAttribute('data-app-version', /^\d+\.\d+\.\d+/)
    await expect
      .poll(() =>
        archadia.application.evaluate(({ BrowserWindow }) =>
          BrowserWindow.getAllWindows().some((browserWindow) => browserWindow.isVisible()),
        ),
      )
      .toBe(true)
  } finally {
    await archadia.close()
  }
})

test('stubs native open dialogs in the Main process', async () => {
  const archadia = await launchArchadia()

  try {
    const firstPath = join(archadia.userDataDir, 'first')
    const secondPath = join(archadia.userDataDir, 'second')

    await stubOpenDialog(archadia.application, [
      { filePaths: [firstPath] },
      { filePaths: [secondPath] },
      { canceled: true },
    ])

    const results = await archadia.application.evaluate(async ({ dialog }) => {
      const first = await dialog.showOpenDialog({ properties: ['openDirectory'] })
      const second = await dialog.showOpenDialog({ properties: ['openDirectory'] })
      const third = await dialog.showOpenDialog({ properties: ['openDirectory'] })
      const fallback = await dialog.showOpenDialog({ properties: ['openDirectory'] })
      return [first, second, third, fallback]
    })

    expect(results).toEqual([
      { canceled: false, filePaths: [firstPath] },
      { canceled: false, filePaths: [secondPath] },
      { canceled: true, filePaths: [] },
      { canceled: true, filePaths: [] },
    ])
  } finally {
    await archadia.close()
  }
})
