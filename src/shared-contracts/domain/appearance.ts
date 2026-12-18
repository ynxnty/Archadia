export const THEMES = ['light', 'dark'] as const

export type Theme = (typeof THEMES)[number]

export interface AppearanceSettings {
  theme: Theme
  motionEnabled: boolean
}

export const DEFAULT_APPEARANCE_SETTINGS: AppearanceSettings = {
  theme: 'light',
  motionEnabled: true,
}
