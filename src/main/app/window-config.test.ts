import { describe, expect, it } from 'vitest'
import { createWindowConfig } from './window-config'

describe('createWindowConfig', () => {
  it('起動するウィンドウのセキュリティ設定を必須の値に固定する', () => {
    const config = createWindowConfig('/app/out/preload/index.js')

    expect(config.webPreferences.preload).toBe('/app/out/preload/index.js')
    expect(config.webPreferences.sandbox).toBe(true)
    expect(config.webPreferences.contextIsolation).toBe(true)
    expect(config.webPreferences.nodeIntegration).toBe(false)
    expect(config.webPreferences.webSecurity).toBe(true)
  })
})
