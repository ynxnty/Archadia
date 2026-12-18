import type {
  AelComponent,
  AelComponentUse,
  AelFlow,
  AelFlowStep,
  AelFlowTarget,
  AelImplBinding,
  AelInvariant,
  AelSpecSnapshot,
} from '@shared-contracts/domain'
import {
  type AelMapReport,
  type AelShowEntityDetail,
  type AelShowQueryReport,
  aelMapReportSchema,
  aelShowQueryReportSchema,
} from '@shared-contracts/schemas/ael-cli'
import type { ZodError } from 'zod'

export type ParseAelSpecResult =
  | { readonly ok: true; readonly snapshot: AelSpecSnapshot }
  | { readonly ok: false; readonly issues: readonly string[] }

function formatIssues(prefix: string, error: ZodError): string[] {
  return error.issues.map((issue) => {
    const path = issue.path.length > 0 ? ` at ${String(issue.path.join('.'))}` : ''
    return `${prefix}${path}: ${issue.message}`
  })
}

function normalizeFlowTarget(value: unknown): AelFlowTarget | null {
  if (typeof value === 'string') {
    return { kind: 'text', id: value }
  }
  if (value !== null && typeof value === 'object' && 'kind' in value && 'id' in value) {
    const kind = (value as { kind?: unknown }).kind
    const id = (value as { id?: unknown }).id
    if (typeof kind === 'string' && typeof id === 'string') {
      return { kind, id }
    }
  }
  return null
}

function normalizeFlowStep(step: unknown): AelFlowStep | null {
  if (step !== null && typeof step === 'object' && 'target' in step && !('kind' in step)) {
    const record = step as { target?: unknown; action?: unknown }
    const target = normalizeFlowTarget(record.target)
    if (!target) {
      return null
    }
    return { target, action: typeof record.action === 'string' ? record.action : null }
  }
  const target = normalizeFlowTarget(step)
  return target ? { target, action: null } : null
}

function getComponentBody(detail: AelShowEntityDetail | undefined) {
  const body = detail?.entity.body
  if (body && typeof body === 'object' && 'Component' in body) {
    return body.Component
  }
  return undefined
}

function getInvariantBody(detail: AelShowEntityDetail) {
  const body = detail.entity.body
  if (body && typeof body === 'object' && 'Invariant' in body) {
    return body.Invariant
  }
  return undefined
}

function getFlowBody(detail: AelShowEntityDetail) {
  const body = detail.entity.body
  if (body && typeof body === 'object' && 'Flow' in body) {
    return body.Flow
  }
  return undefined
}

function normalizeComponentUse(
  sourceComponentId: string,
  use: NonNullable<NonNullable<ReturnType<typeof getComponentBody>>['uses']>[number],
): AelComponentUse | null {
  if ('target' in use) {
    const purpose = 'purpose' in use && typeof use.purpose === 'string' ? use.purpose : null
    const via = 'via' in use && Array.isArray(use.via) ? use.via.map((ref) => ref.id) : []
    return {
      sourceComponentId,
      targetComponentId: use.target.id,
      purpose,
      via,
    }
  }
  return {
    sourceComponentId,
    targetComponentId: use.id,
    purpose: null,
    via: [],
  }
}

function normalizeComponentForbid(
  forbid: NonNullable<NonNullable<ReturnType<typeof getComponentBody>>['forbids']>[number],
): string {
  return 'target' in forbid ? forbid.target.id : forbid.id
}

export function buildAelSnapshot(map: AelMapReport, inspect: AelShowQueryReport): AelSpecSnapshot {
  const details = new Map<string, AelShowEntityDetail>()
  for (const detail of inspect.matches) {
    details.set(`${detail.entity.key.kind}:${detail.entity.key.id}`, detail)
  }

  const mapComponentIds = new Set(map.components.map((component) => component.id))
  const externalIds = (map.external_components ?? []).filter((id) => !mapComponentIds.has(id))

  const components: AelComponent[] = []
  const bindings: AelImplBinding[] = []
  const uses: AelComponentUse[] = []

  const componentSeeds = [
    ...map.components.map((component) => ({
      id: component.id,
      mapComponent: component as typeof component | undefined,
      external: false,
    })),
    ...externalIds.map((id) => ({ id, mapComponent: undefined, external: true })),
  ].sort((left, right) => left.id.localeCompare(right.id))

  for (const seed of componentSeeds) {
    const detail = details.get(`component:${seed.id}`)
    const body = getComponentBody(detail)
    const owns = detail?.impl_binding?.owns ?? seed.mapComponent?.owns ?? []
    const packages = detail?.impl_binding?.packages ?? []
    const ownPurposes = detail?.impl_binding?.own_purposes ?? {}

    const forbids =
      seed.mapComponent?.forbids ?? (body?.forbids ?? []).map(normalizeComponentForbid)

    components.push({
      id: seed.id,
      title: detail?.entity.title ?? seed.id,
      statement: seed.mapComponent?.statement ?? detail?.entity.statement ?? '',
      description: detail?.entity.description ?? null,
      parent: seed.mapComponent?.parent ?? body?.parent?.id ?? null,
      external: seed.external || (body?.external ?? false),
      runtime: body?.runtime ?? null,
      visibility: body?.visibility ?? null,
      forbids: [...forbids],
    })

    bindings.push({
      componentId: seed.id,
      owns: [...owns],
      packages: [...packages],
      ownPurposes: { ...ownPurposes },
    })

    for (const use of body?.uses ?? []) {
      const normalized = normalizeComponentUse(seed.id, use)
      if (normalized) {
        uses.push(normalized)
      }
    }
  }

  uses.sort((left, right) => {
    return (
      left.sourceComponentId.localeCompare(right.sourceComponentId) ||
      left.targetComponentId.localeCompare(right.targetComponentId) ||
      (left.purpose ?? '').localeCompare(right.purpose ?? '')
    )
  })

  const invariants: AelInvariant[] = inspect.matches
    .filter((detail) => detail.entity.key.kind === 'invariant')
    .map((detail) => {
      const body = getInvariantBody(detail)
      return {
        id: detail.entity.key.id,
        title: detail.entity.title,
        statement: detail.entity.statement,
        category: body?.category ?? null,
        scope: (body?.scope ?? []).map((ref) => ref.id),
      }
    })
    .sort((left, right) => left.id.localeCompare(right.id))

  const flows: AelFlow[] = inspect.matches
    .filter((detail) => detail.entity.key.kind === 'flow')
    .map((detail) => {
      const body = getFlowBody(detail)
      const steps = (body?.steps ?? [])
        .map(normalizeFlowStep)
        .filter((step): step is AelFlowStep => step !== null)
      return {
        id: detail.entity.key.id,
        title: detail.entity.title,
        statement: detail.entity.statement,
        description: detail.entity.description ?? null,
        mode: body?.mode ?? 'pipeline',
        trigger: normalizeFlowTarget(body?.trigger),
        steps,
        preserves: (body?.preserves ?? []).map((ref) => ref.id),
      }
    })
    .sort((left, right) => left.id.localeCompare(right.id))

  return { components, bindings, uses, invariants, flows }
}

export function parseAelSpec(mapData: unknown, inspectData: unknown): ParseAelSpecResult {
  const mapResult = aelMapReportSchema.safeParse(mapData)
  if (!mapResult.success) {
    return { ok: false, issues: formatIssues('ael map --json', mapResult.error) }
  }

  const inspectResult = aelShowQueryReportSchema.safeParse(inspectData)
  if (!inspectResult.success) {
    return {
      ok: false,
      issues: formatIssues('ael inspect --all --json', inspectResult.error),
    }
  }

  return { ok: true, snapshot: buildAelSnapshot(mapResult.data, inspectResult.data) }
}
