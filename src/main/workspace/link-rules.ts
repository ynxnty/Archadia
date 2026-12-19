import type { AdrSummary } from '@shared-contracts/domain'

interface ReferenceTarget {
  id: string
  filePath: string
}

const ADR_ID_PATTERN = /(?<![A-Za-z0-9])ADR-(\d{1,4})(?!\d)/gi

export function canonicalAdrId(value: string): string | null {
  const match = /^ADR-(\d{1,4})$/i.exec(value.trim())
  if (!match?.[1]) {
    return null
  }
  return `ADR-${match[1].padStart(4, '0')}`
}

export function extractAdrBodyReferences(
  body: string,
  adrs: readonly Pick<AdrSummary, 'id' | 'filePath'>[],
): Map<string, string[]> {
  const targets = new Map<string, ReferenceTarget>()
  for (const adr of adrs) {
    targets.set(adr.id, { id: adr.id, filePath: adr.filePath })
  }
  const references = new Map<string, Set<string>>()
  const addReference = (adrId: string, reference: string) => {
    const existing = references.get(adrId) ?? new Set<string>()
    existing.add(reference)
    references.set(adrId, existing)
  }

  for (const match of body.matchAll(ADR_ID_PATTERN)) {
    const raw = match[0]
    const number = match[1]
    if (!raw || !number) {
      continue
    }
    const id = `ADR-${number.padStart(4, '0')}`
    if (targets.has(id)) {
      addReference(id, raw)
    }
  }

  for (const target of targets.values()) {
    if (target.filePath.length > 0 && body.includes(target.filePath)) {
      addReference(target.id, target.filePath)
    }
  }

  return new Map(
    [...references.entries()]
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([id, refs]) => [id, [...refs].sort((left, right) => left.localeCompare(right))]),
  )
}
