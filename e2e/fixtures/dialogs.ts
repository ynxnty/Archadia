import type { ElectronApplication } from '@playwright/test'

export interface StubDialogResult {
  canceled?: boolean
  filePaths?: string[]
}

/**
 * Replaces `dialog.showOpenDialog` in the Electron Main process with a deterministic queue.
 *
 * The last result is reused when the app opens more dialogs than the queue contains. Once the
 * queue is empty a canceled dialog is returned.
 */
interface OpenedUrlGlobal {
  __archadiaOpenedUrls?: string[]
}

export async function stubOpenExternal(application: ElectronApplication): Promise<void> {
  await application.evaluate(({ shell }) => {
    const urls: string[] = []
    ;(globalThis as OpenedUrlGlobal).__archadiaOpenedUrls = urls
    shell.openExternal = async (url: string) => {
      urls.push(url)
    }
  })
}

export async function getOpenedExternalUrls(application: ElectronApplication): Promise<string[]> {
  return application.evaluate(() => (globalThis as OpenedUrlGlobal).__archadiaOpenedUrls ?? [])
}

export async function stubOpenDialog(
  application: ElectronApplication,
  results: StubDialogResult | StubDialogResult[],
): Promise<void> {
  const queue = Array.isArray(results) ? results : [results]
  const serialized = queue.map((result) => ({
    canceled: result.canceled ?? false,
    filePaths: [...(result.filePaths ?? [])],
  }))

  await application.evaluate(({ dialog }, responses) => {
    dialog.showOpenDialog = async () => {
      const response = responses.shift() ?? { canceled: true, filePaths: [] }
      return { canceled: response.canceled, filePaths: response.filePaths }
    }
  }, serialized)
}
