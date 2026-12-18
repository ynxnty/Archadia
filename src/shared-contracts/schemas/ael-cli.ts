import { z } from 'zod'

const entityKinds = [
  'requirement',
  'constraint',
  'invariant',
  'measure',
  'component',
  'interface',
  'state',
  'operation',
  'flow',
  'config',
  'decision',
  'tradeoff',
  'assumption',
] as const

const entityKindSchema = z.enum(entityKinds)
const nonEmptyString = z.string().min(1)
const nonnegativeInteger = z.number().int().nonnegative()

function entityRefSchema<K extends (typeof entityKinds)[number]>(kind: K) {
  return z.strictObject({
    kind: z.literal(kind),
    id: nonEmptyString,
  })
}

const entityKeySchema = z.strictObject({
  kind: entityKindSchema,
  id: nonEmptyString,
})

const configRefSchema = entityRefSchema('config')
const requirementRefSchema = entityRefSchema('requirement')
const constraintRefSchema = entityRefSchema('constraint')
const invariantRefSchema = entityRefSchema('invariant')
const interfaceRefSchema = entityRefSchema('interface')
const stateRefSchema = entityRefSchema('state')
const operationRefSchema = entityRefSchema('operation')
const flowRefSchema = entityRefSchema('flow')
const componentRefSchema = entityRefSchema('component')
const decisionRefSchema = entityRefSchema('decision')

const configGateSchema = z.strictObject({
  config: configRefSchema,
  any_of: z.array(z.string()),
})

const boundsSchema = z.array(z.unknown())

const mapIdsSchema = z.strictObject({
  ids: z.array(z.string()),
  omitted: nonnegativeInteger,
})

const mapFacetsSchema = z.strictObject({
  intent: nonnegativeInteger,
  architecture: nonnegativeInteger,
  behavior: nonnegativeInteger,
  reasoning: nonnegativeInteger,
  requirements: mapIdsSchema,
  decisions: mapIdsSchema,
  flows: mapIdsSchema,
})

const mapComponentSchema = z.strictObject({
  id: nonEmptyString,
  parent: nonEmptyString.nullable().optional(),
  owns: z.array(z.string()).optional(),
  forbids: z.array(z.string()).optional(),
  statement: z.string(),
})

const mapRuleSchema = z.strictObject({
  entity: nonEmptyString,
  category: z.string().optional(),
  statement: z.string(),
  scope: z.array(z.string()).optional(),
  description: z.string().nullable().optional(),
  when: z.array(configGateSchema).optional(),
  assumes: z.array(z.string()).optional(),
  bounds: boundsSchema.optional(),
})

const mapEffectForbidSchema = z.strictObject({
  entity: nonEmptyString,
  effects: z.array(z.enum(['blocking', 'allocates', 'io', 'unsafe'])),
})

export const aelMapReportSchema = z.strictObject({
  system: z.string(),
  corpus_status: z.enum(['complete', 'partial']),
  total_entities: nonnegativeInteger,
  facets: mapFacetsSchema,
  unverified_gaps: nonnegativeInteger,
  pin_status: z.enum(['present', 'missing', 'unreadable']),
  components: z.array(mapComponentSchema),
  external_components: z.array(z.string()).optional(),
  constraints: z.array(mapRuleSchema).optional(),
  invariants: z.array(mapRuleSchema).optional(),
  local_invariants: nonnegativeInteger,
  forbidden_effects: z.array(mapEffectForbidSchema).optional(),
})


const sourceAnchorSchema = z.union([
  z.strictObject({
    kind: z.literal('symbol'),
    name: z.string(),
    file: z.string().optional(),
    purpose: z.string().nullable().optional(),
  }),
  z.strictObject({
    kind: z.literal('label'),
    tag: z.string(),
    purpose: z.string().nullable().optional(),
  }),
  z.strictObject({
    kind: z.literal('file'),
    path: z.string(),
    purpose: z.string().nullable().optional(),
  }),
])

const implBindingSchema = z.strictObject({
  owns: z.array(z.string()).optional(),
  own_purposes: z.record(z.string(), z.string()).optional(),
  packages: z.array(z.string()).optional(),
  code: z.array(sourceAnchorSchema).optional(),
  verified_by: z.array(sourceAnchorSchema).optional(),
  unverified: z.array(z.strictObject({ reason: z.string() })).optional(),
})

const componentUsePartSchema = z.union([operationRefSchema, stateRefSchema, configRefSchema])

const componentUseSchema = z.union([
  componentRefSchema,
  z.strictObject({
    target: componentRefSchema,
    purpose: z.string().optional(),
    via: z.array(interfaceRefSchema).optional(),
    parts: z.array(componentUsePartSchema).optional(),
  }),
])

const forbidRuleSchema = z.union([constraintRefSchema, invariantRefSchema, decisionRefSchema])

const componentForbidSchema = z.union([
  componentRefSchema,
  z.strictObject({
    target: componentRefSchema,
    per: z.array(forbidRuleSchema).optional(),
    reason: z.string().optional(),
  }),
])

const componentSpecSchema = z.strictObject({
  parent: componentRefSchema.optional(),
  external: z.boolean(),
  visibility: z.enum(['public', 'internal']),
  runtime: z.string().optional(),
  uses: z.array(componentUseSchema).optional(),
  forbids: z.array(componentForbidSchema).optional(),
  implements: z.array(interfaceRefSchema).optional(),
  consumes: z.array(interfaceRefSchema).optional(),
  satisfies: z.array(requirementRefSchema).optional(),
  preserves: z.array(invariantRefSchema).optional(),
})

const invariantSpecSchema = z.strictObject({
  category: z.enum(['safety', 'security', 'consistency', 'liveness', 'budget']),
  scope: z.array(entityKeySchema).optional(),
  when: z.array(configGateSchema).optional(),
  bounds: boundsSchema.optional(),
  assumes: z.array(entityKeySchema).optional(),
})

const stepTargetSchema = z.union([
  operationRefSchema,
  flowRefSchema,
  componentRefSchema,
  z.string(),
])

const stepSchema = z.union([
  stepTargetSchema,
  z.strictObject({
    target: stepTargetSchema,
    action: z.string().optional(),
    on_error: z.union([operationRefSchema, flowRefSchema]).optional(),
  }),
])

const flowSpecSchema = z.strictObject({
  mode: z.enum(['pipeline', 'reconcile', 'loop', 'recovery']),
  trigger: z.union([operationRefSchema, z.string()]).optional(),
  watches: z.array(stateRefSchema).optional(),
  recovers: z.array(entityKeySchema).optional(),
  steps: z.array(stepSchema).optional(),
  effects: z.unknown().optional(),
  when: z.array(configGateSchema).optional(),
  satisfies: z.array(requirementRefSchema).optional(),
  preserves: z.array(invariantRefSchema).optional(),
})

function otherBodySchema<K extends string>(key: K) {
  const shape: Record<K, z.ZodUnknown> = { [key]: z.unknown() } as Record<K, z.ZodUnknown>
  return z.strictObject(shape)
}

const entityBodySchema = z.union([
  z.strictObject({ Component: componentSpecSchema }),
  z.strictObject({ Invariant: invariantSpecSchema }),
  z.strictObject({ Flow: flowSpecSchema }),
  otherBodySchema('Requirement'),
  otherBodySchema('Constraint'),
  otherBodySchema('Measure'),
  otherBodySchema('Interface'),
  otherBodySchema('State'),
  otherBodySchema('Operation'),
  otherBodySchema('Config'),
  otherBodySchema('Decision'),
  otherBodySchema('Tradeoff'),
  otherBodySchema('Assumption'),
])

const entitySchema = z.strictObject({
  key: entityKeySchema,
  subtype: z.string().optional(),
  title: z.string(),
  statement: z.string(),
  description: z.string().optional(),
  rationale: z.string().optional(),
  body: entityBodySchema,
  extra: z.record(z.string(), z.unknown()).optional(),
  loc: z
    .strictObject({
      file: z.string(),
      line: z.number().int().nonnegative(),
    })
    .optional(),
})

const edgeSchema = z.strictObject({
  src: entityKeySchema,
  rel: z.string(),
  dst: entityKeySchema,
})

const showEntityDetailSchema = z.strictObject({
  entity: entitySchema,
  impl_binding: implBindingSchema.optional(),
  security_binding: z.unknown().optional(),
  bounds: boundsSchema.optional(),
  tradeoffs: z.array(z.unknown()).optional(),
  outgoing: z.array(edgeSchema).optional(),
  incoming: z.array(edgeSchema).optional(),
})

export const aelShowQueryReportSchema = z.strictObject({
  view: z.literal('query'),
  query: z.string(),
  matches: z.array(showEntityDetailSchema),
  compile_errors: z.array(z.string()).optional(),
})

export type AelMapReport = z.infer<typeof aelMapReportSchema>
export type AelShowQueryReport = z.infer<typeof aelShowQueryReportSchema>
export type AelShowEntityDetail = z.infer<typeof showEntityDetailSchema>
