import { z } from 'zod'
import { SEARCH_RESULT_KINDS } from '../domain/search'

export const searchResultSchema = z.strictObject({
  kind: z.enum(SEARCH_RESULT_KINDS),
  id: z.string().min(1),
  title: z.string(),
  subtitle: z.string().nullable(),
  number: z.number().int().positive().nullable(),
})

export const searchQueryInputSchema = z.strictObject({
  id: z.string().min(1),
  query: z.string().max(200),
  limit: z.number().int().min(1).max(100).optional(),
})

export const searchQueryResultSchema = z.strictObject({
  workspaceId: z.string().min(1),
  query: z.string(),
  results: z.array(searchResultSchema),
})
