import { z } from 'zod'
import { UPDATE_CHECK_STATUSES } from '../domain/update'

export const updateCheckResultSchema = z.strictObject({
  status: z.enum(UPDATE_CHECK_STATUSES),
  currentVersion: z.string().min(1),
  latestVersion: z.string().min(1).nullable(),
  releaseUrl: z.string().min(1).nullable(),
  checkedAt: z.string().min(1),
})

export const checkForUpdatesInputSchema = z
  .strictObject({
    force: z.boolean().optional(),
  })
  .optional()
