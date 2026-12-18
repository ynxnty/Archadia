import { z } from 'zod'
import { THEMES } from '../domain/appearance'

export const themeSchema = z.enum(THEMES)

export const appearanceSettingsSchema = z.strictObject({
  theme: themeSchema,
  motionEnabled: z.boolean(),
})
