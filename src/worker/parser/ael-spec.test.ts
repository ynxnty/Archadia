import { describe, expect, it } from 'vitest'
import { parseAelSpec } from './ael-spec'

function componentDetail(
  id: string,
  options: {
    external?: boolean
    owns?: string[]
    parent?: string
    uses?: unknown[]
    title?: string
  } = {},
) {
  return {
    entity: {
      key: { kind: 'component', id },
      title: options.title ?? id,
      statement: `Statement for ${id}`,
      description: `Description for ${id}`,
      body: {
        Component: {
          ...(options.parent ? { parent: { kind: 'component', id: options.parent } } : {}),
          external: options.external ?? false,
          visibility: 'public',
          runtime: 'electron_main',
          ...(options.uses ? { uses: options.uses } : {}),
        },
      },
      loc: { file: '.ael/system.k', line: 1 },
    },
    ...(options.owns
      ? { impl_binding: { owns: options.owns, packages: [], own_purposes: {} } }
      : {}),
    outgoing: [],
    incoming: [],
  }
}

function validMapReport() {
  return {
    system: 'Repository',
    corpus_status: 'complete',
    total_entities: 5,
    facets: {
      intent: 1,
      architecture: 3,
      behavior: 1,
      reasoning: 0,
      requirements: { ids: [], omitted: 0 },
      decisions: { ids: [], omitted: 0 },
      flows: { ids: ['flow'], omitted: 0 },
    },
    unverified_gaps: 0,
    pin_status: 'present',
    components: [
      { id: 'alpha', owns: ['src/a/**'], forbids: ['beta'], statement: 'Alpha statement' },
      { id: 'beta', owns: ['src/b/**'], statement: 'Beta statement' },
    ],
    external_components: ['external'],
    invariants: [],
    local_invariants: 1,
  }
}

function validInspectReport() {
  return {
    view: 'query',
    query: '',
    matches: [
      componentDetail('alpha', {
        owns: ['src/a/**'],
        uses: [
          {
            target: { kind: 'component', id: 'beta' },
            purpose: 'Calls beta',
            via: [{ kind: 'interface', id: 'alpha_beta' }],
          },
          { kind: 'component', id: 'external' },
        ],
        title: 'Alpha',
      }),
      componentDetail('beta', { owns: ['src/b/**'], title: 'Beta' }),
      componentDetail('external', { external: true, title: 'External' }),
      {
        entity: {
          key: { kind: 'invariant', id: 'inv' },
          title: 'Invariant title',
          statement: 'Invariant statement',
          body: {
            Invariant: {
              category: 'security',
              scope: [{ kind: 'component', id: 'alpha' }],
            },
          },
        },
      },
      {
        entity: {
          key: { kind: 'flow', id: 'flow' },
          title: 'Flow title',
          statement: 'Flow statement',
          description: 'Flow description',
          body: {
            Flow: {
              mode: 'pipeline',
              trigger: { kind: 'operation', id: 'alpha::do' },
              steps: [
                { kind: 'operation', id: 'alpha::do' },
                'free text',
                { target: { kind: 'flow', id: 'other' }, action: 'then' },
              ],
              preserves: [{ kind: 'invariant', id: 'inv' }],
            },
          },
        },
      },
    ],
  }
}

describe('AEL spec parser', () => {
  it('builds a deterministic snapshot from map and inspect reports', () => {
    const result = parseAelSpec(validMapReport(), validInspectReport())

    expect(result.ok).toBe(true)
    if (!result.ok) {
      return
    }

    expect(result.snapshot.components.map((component) => component.id)).toEqual([
      'alpha',
      'beta',
      'external',
    ])
    expect(result.snapshot.components.find((component) => component.id === 'alpha')).toMatchObject({
      title: 'Alpha',
      statement: 'Alpha statement',
      parent: null,
      external: false,
      runtime: 'electron_main',
      visibility: 'public',
      forbids: ['beta'],
    })
    expect(
      result.snapshot.components.find((component) => component.id === 'external'),
    ).toMatchObject({
      external: true,
      title: 'External',
    })
    expect(result.snapshot.bindings).toEqual([
      { componentId: 'alpha', owns: ['src/a/**'], packages: [], ownPurposes: {} },
      { componentId: 'beta', owns: ['src/b/**'], packages: [], ownPurposes: {} },
      { componentId: 'external', owns: [], packages: [], ownPurposes: {} },
    ])
    expect(result.snapshot.uses).toEqual([
      {
        sourceComponentId: 'alpha',
        targetComponentId: 'beta',
        purpose: 'Calls beta',
        via: ['alpha_beta'],
      },
      {
        sourceComponentId: 'alpha',
        targetComponentId: 'external',
        purpose: null,
        via: [],
      },
    ])
    expect(result.snapshot.invariants).toEqual([
      {
        id: 'inv',
        title: 'Invariant title',
        statement: 'Invariant statement',
        category: 'security',
        scope: ['alpha'],
      },
    ])
    expect(result.snapshot.flows).toEqual([
      {
        id: 'flow',
        title: 'Flow title',
        statement: 'Flow statement',
        description: 'Flow description',
        mode: 'pipeline',
        trigger: { kind: 'operation', id: 'alpha::do' },
        steps: [
          { target: { kind: 'operation', id: 'alpha::do' }, action: null },
          { target: { kind: 'text', id: 'free text' }, action: null },
          { target: { kind: 'flow', id: 'other' }, action: 'then' },
        ],
        preserves: ['inv'],
      },
    ])
  })

  it('reports schema validation failures for both reports', () => {
    const invalidMap = parseAelSpec(
      { ...validMapReport(), components: 'not-an-array' },
      validInspectReport(),
    )
    expect(invalidMap.ok).toBe(false)
    if (!invalidMap.ok) {
      expect(invalidMap.issues[0]).toContain('ael map --json')
    }

    const invalidInspect = parseAelSpec(validMapReport(), {
      ...validInspectReport(),
      matches: [{ entity: { key: { kind: 'flow', id: 'broken' } } }],
    })
    expect(invalidInspect.ok).toBe(false)
    if (!invalidInspect.ok) {
      expect(invalidInspect.issues[0]).toContain('ael inspect --all --json')
    }
  })
})
