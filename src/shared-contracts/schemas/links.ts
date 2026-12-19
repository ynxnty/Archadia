import { z } from 'zod'
import { ADR_LINK_ROUTE_KINDS } from '../domain/links'

export const adrLinkRouteSchema = z.strictObject({
  via: z.enum(ADR_LINK_ROUTE_KINDS),
  components: z.array(z.string().min(1)),
  references: z.array(z.string()),
  pullRequestNumbers: z.array(z.number().int().positive()),
})

export const linkedAdrSchema = z.strictObject({
  adrId: z.string().min(1),
  title: z.string(),
  routes: z.array(adrLinkRouteSchema),
})

export const pullRequestLinksSchema = z.strictObject({
  number: z.number().int().positive(),
  title: z.string(),
  impactedComponentIds: z.array(z.string().min(1)),
  closingIssueNumbers: z.array(z.number().int().positive()),
  adrs: z.array(linkedAdrSchema),
})

export const issueLinksSchema = z.strictObject({
  number: z.number().int().positive(),
  title: z.string(),
  closingPullRequestNumbers: z.array(z.number().int().positive()),
  impactedComponentIds: z.array(z.string().min(1)),
  adrs: z.array(linkedAdrSchema),
})

export const adrPullRequestLinksSchema = z.strictObject({
  adrId: z.string().min(1),
  title: z.string(),
  pullRequestNumbers: z.array(z.number().int().positive()),
})

export const workspaceLinksResultSchema = z.strictObject({
  workspaceId: z.string().min(1),
  pullRequests: z.array(pullRequestLinksSchema),
  issues: z.array(issueLinksSchema),
  adrs: z.array(adrPullRequestLinksSchema),
})
