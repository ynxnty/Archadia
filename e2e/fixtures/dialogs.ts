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
