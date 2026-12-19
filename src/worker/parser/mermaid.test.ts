import { describe, expect, it } from 'vitest'
import { parseAdrDiagrams, parseMermaidDiagram } from './mermaid'

describe('Mermaid sequence diagram parser', () => {
  it('parses participants, aliases, messages, and self messages in order', () => {
    const block = parseMermaidDiagram(
      `sequenceDiagram
    participant W as Watcher (@parcel/watcher)
    actor U as UtilityProcess
    participant A as ael CLI
    W->>U: .ael/** 変更 (デバウンス後)
    U->>A: ael map --json
    A-->>U: JSON (stdout)
    U->>U: Zod で検証
    %% a comment
`,
      0,
    )

    expect(block).toEqual({
      index: 0,
      kind: 'sequence',
      source: expect.stringContaining('sequenceDiagram'),
      supported: true,
      unsupportedSyntax: [],
      sequence: {
        actors: [
          { id: 'W', label: 'Watcher (@parcel/watcher)' },
          { id: 'U', label: 'UtilityProcess' },
          { id: 'A', label: 'ael CLI' },
        ],
        steps: [
          { from: 'W', to: 'U', label: '.ael/** 変更 (デバウンス後)' },
          { from: 'U', to: 'A', label: 'ael map --json' },
          { from: 'A', to: 'U', label: 'JSON (stdout)' },
          { from: 'U', to: 'U', label: 'Zod で検証' },
        ],
      },
    })
  })

  it('marks alt, loop, notes, and activation syntax as unsupported', () => {
    const block = parseMermaidDiagram(
      `sequenceDiagram
    participant W as Watcher
    participant U as UtilityProcess
    W->>U: change
    alt 検証成功
        U->>U: save
    else 検証失敗
        U->>U: error
    end
    loop retry
        W->>U: retry
    end
    Note over W,U: note
`,
      2,
    )

    expect(block.kind).toBe('sequence')
    expect(block.index).toBe(2)
    expect(block.supported).toBe(false)
    expect(block.unsupportedSyntax).toEqual(['alt', 'else', 'end', 'loop', 'note'])
    expect(block.sequence?.actors.map((actor) => actor.id)).toEqual(['W', 'U'])
    expect(block.sequence?.steps).toEqual([
      { from: 'W', to: 'U', label: 'change' },
      { from: 'U', to: 'U', label: 'save' },
      { from: 'U', to: 'U', label: 'error' },
      { from: 'W', to: 'U', label: 'retry' },
    ])
  })

  it('marks non-sequence Mermaid diagrams as other and unsupported', () => {
    const block = parseMermaidDiagram('graph TD\n  A --> B', 0)
    expect(block).toMatchObject({
      index: 0,
      kind: 'other',
      supported: false,
      unsupportedSyntax: [],
      sequence: null,
    })
  })

  it('extracts only mermaid fenced blocks from ADR Markdown', () => {
    const blocks = parseAdrDiagrams(`# ADR

\`\`\`ts
const notDiagram = true
\`\`\`

\`\`\`mermaid
sequenceDiagram
  participant A
  participant B
  A->>B: hello
\`\`\`

~~~mermaid
graph TD
  A --> B
~~~
`)

    expect(blocks).toHaveLength(2)
    expect(blocks[0]).toMatchObject({
      index: 0,
      kind: 'sequence',
      supported: true,
      sequence: {
        actors: [
          { id: 'A', label: 'A' },
          { id: 'B', label: 'B' },
        ],
        steps: [{ from: 'A', to: 'B', label: 'hello' }],
      },
    })
    expect(blocks[1]).toMatchObject({ index: 1, kind: 'other', supported: false })
  })
})
