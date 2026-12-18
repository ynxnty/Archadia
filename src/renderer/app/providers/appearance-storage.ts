import { rpcClient } from '@/shared/api'
import type { AppearanceStorage } from '@/shared/config'

export const appearanceStorage: AppearanceStorage = {
  load: () => rpcClient.app.appearance.get(),
  save: async (settings) => {
    await rpcClient.app.appearance.set(settings)
  },
}
