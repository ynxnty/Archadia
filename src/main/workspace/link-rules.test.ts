import { describe, expect, it } from 'vitest'
import { canonicalAdrId, extractAdrBodyReferences } from './link-rules'

const adrs = [
  { id: 'ADR-0001', filePath: 'docs/adr/0001-one.md' },
  { id: 'ADR-0002', filePath: 'docs/adr/0002-two.md' },
  { id: 'ADR-0012', filePath: 'docs/adr/0012-orpc.md' },
]

describe('ADR body reference rules', () => {
  it('recognizes case-insensitive and non-zero-padded ADR ids', () => {
    expect(canonicalAdrId('adr-12')).toBe('ADR-0012')
    expect(canonicalAdrId('ADR-0002')).toBe('ADR-0002')
    expect(canonicalAdrId('ADR-12345')).toBeNull()

    const refs = extractAdrBodyReferences('See ADR-12, adr-1 and ADR-0001.', adrs)
    expect(refs).toEqual(
      new Map([
        ['ADR-0001', ['ADR-0001', 'adr-1']],
        ['ADR-0012', ['ADR-12']],
      ]),
    )
  })

  it('recognizes repository-relative ADR paths and ignores unrelated references', () => {
    const refs = extractAdrBodyReferences(
      'Body mentions docs/adr/0002-two.md and #12, but not ADR-0099 or ADR-12345.',
      adrs,
    )
    expect(refs).toEqual(new Map([['ADR-0002', ['docs/adr/0002-two.md']]]))
  })

  it('merges id and path references for the same ADR', () => {
    const refs = extractAdrBodyReferences('ADR-0002 is described in docs/adr/0002-two.md', adrs)
    expect(refs.get('ADR-0002')).toEqual(['ADR-0002', 'docs/adr/0002-two.md'])
  })
})
