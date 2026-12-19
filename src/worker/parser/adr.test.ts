import { describe, expect, it } from 'vitest'
import { parseAdrDocument } from './adr'

describe('ADR parser', () => {
  it('parses a MADR with frontmatter, consequences subsections, and component links', () => {
    const document = parseAdrDocument({
      fileName: '0012-orpc-messageport.md',
      content: `---
status: proposed
date: 2026-12-10
components: [orpc_bridge, keychain_vault]
---
# In-Memory oRPC over Electron MessagePort

## Context and Problem Statement

Manual IPC channels bypass validation and expose leaks.

## Decision Drivers

- Runtime validation at every boundary

## Considered Options

- Manual ipcMain channels
- oRPC with Zod

## Decision Outcome

Chosen oRPC over MessagePort.

### Consequences

- Good, because every boundary is validated.
- Bad, because MessagePort wiring adds setup code.
`,
    })

    expect(document).toEqual({
      title: 'In-Memory oRPC over Electron MessagePort',
      status: 'proposed',
      date: '2026-12-10',
      format: 'madr',
      parsed: true,
      components: ['orpc_bridge', 'keychain_vault'],
      context: 'Manual IPC channels bypass validation and expose leaks.',
      decision: 'Chosen oRPC over MessagePort.',
      consequences: {
        positive: ['Good, because every boundary is validated.'],
        tradeoffs: ['Bad, because MessagePort wiring adds setup code.'],
      },
      diagrams: [],
    })
  })

  it('parses MADR Positive and Negative consequence headings', () => {
    const document = parseAdrDocument({
      fileName: '0013-etag-cache.md',
      content: `# Offline-first cache

## Context

Rate limits are exhausted by polling.

## Decision

Persist ETags.

## Consequences

### Positive

- Unchanged lists cost no rate limit budget.
- Works offline.

### Negative

- Requires a migration.

### Tradeoffs

- More local state to invalidate.
`,
    })

    expect(document.parsed).toBe(true)
    expect(document.format).toBe('madr')
    expect(document.consequences).toEqual({
      positive: ['Unchanged lists cost no rate limit budget.', 'Works offline.'],
      tradeoffs: ['Requires a migration.', 'More local state to invalidate.'],
    })
  })

  it('parses a Nygard-style ADR using Status and Date lines', () => {
    const document = parseAdrDocument({
      fileName: '0001-record-decisions.md',
      content: `# Record architecture decisions

Status: accepted
Date: 2026-12-18

## Context

Architecture decisions need a durable record.

## Decision

We will keep ADRs in docs/adr.

## Consequences

- Positive: Decisions are easy to find.
- Negative: Authors must maintain the files.
`,
    })

    expect(document).toMatchObject({
      title: 'Record architecture decisions',
      status: 'accepted',
      date: '2026-12-18',
      format: 'nygard',
      parsed: true,
      components: [],
      context: 'Architecture decisions need a durable record.',
      decision: 'We will keep ADRs in docs/adr.',
      consequences: {
        positive: ['Positive: Decisions are easy to find.'],
        tradeoffs: ['Negative: Authors must maintain the files.'],
      },
    })
  })

  it('marks ADRs with unrecognized headings as unparsed and keeps metadata', () => {
    const document = parseAdrDocument({
      fileName: '0042-unstructured.md',
      content: `---
status: accepted
components:
  - renderer_fsd
---
# Free-form notes

## Random heading

This file does not follow MADR or Nygard headings.
`,
    })

    expect(document).toEqual({
      title: 'Free-form notes',
      status: 'accepted',
      date: null,
      format: 'unparsed',
      parsed: false,
      components: ['renderer_fsd'],
      context: null,
      decision: null,
      consequences: { positive: [], tradeoffs: [] },
      diagrams: [],
    })
  })

  it('falls back to the file name when no H1 heading exists', () => {
    const document = parseAdrDocument({
      fileName: '0007-plain.md',
      content: 'Plain prose without headings.',
    })

    expect(document.title).toBe('0007-plain')
    expect(document.parsed).toBe(false)
  })
})
