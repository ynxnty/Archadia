import type {
  AdrDiagramBlock,
  AdrSequenceActor,
  AdrSequenceDiagram,
  AdrSequenceStep,
} from '@shared-contracts/domain'

const FENCE_PATTERN = /^\s*(`{3,}|~{3,})\s*([^\s`]*)?.*$/
const MESSAGE_PATTERN = /^(.+?)\s*(-->>|->>|-->|->|--x|-x|--\)|-\))\s*(.+?)\s*:\s*(.*)$/
const PARTICIPANT_PATTERN = /^(participant|actor)\s+(.+?)(?:\s+as\s+(.+))?$/i
const UNSUPPORTED_KEYWORDS = [
  'alt',
  'else',
  'end',
  'opt',
  'loop',
  'par',
  'and',
  'critical',
  'option',
  'break',
  'rect',
  'activate',
  'deactivate',
  'autonumber',
  'note',
  'box',
  'link',
]

function stripQuotes(value: string): string {
  const trimmed = value.trim()
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim()
  }
  return trimmed
}

function parseSequenceDiagram(lines: readonly string[]): {
  sequence: AdrSequenceDiagram
  unsupportedSyntax: string[]
} {
  const actors: AdrSequenceActor[] = []
  const actorIds = new Map<string, AdrSequenceActor>()
  const steps: AdrSequenceStep[] = []
  const unsupported: string[] = []
  const unsupportedSeen = new Set<string>()

  const addActor = (id: string, label: string): void => {
    const normalizedId = id.trim()
    if (!normalizedId || actorIds.has(normalizedId)) {
      return
    }
    const actor: AdrSequenceActor = { id: normalizedId, label: label.trim() || normalizedId }
    actorIds.set(normalizedId, actor)
    actors.push(actor)
  }

  const markUnsupported = (keyword: string): void => {
    const normalized = keyword.toLowerCase()
    if (!unsupportedSeen.has(normalized)) {
      unsupportedSeen.add(normalized)
      unsupported.push(normalized)
    }
  }

  for (const rawLine of lines) {
    const line = rawLine.trim()
    if (!line || line.startsWith('%%') || /^sequenceDiagram\b/.test(line)) {
      continue
    }

    const participant = PARTICIPANT_PATTERN.exec(line)
    if (participant?.[2]) {
      const id = stripQuotes(participant[2])
      const label = participant[3] ? stripQuotes(participant[3]) : id
      addActor(id, label)
      continue
    }

    const message = MESSAGE_PATTERN.exec(line)
    if (message?.[1] && message[3]) {
      const from = stripQuotes(message[1])
      const to = stripQuotes(message[3])
      const label = message[4]?.trim() ?? ''
      addActor(from, from)
      addActor(to, to)
      steps.push({ from, to, label })
      continue
    }

    const keyword = line.split(/\s+/)[0]?.toLowerCase() ?? ''
    if (keyword && UNSUPPORTED_KEYWORDS.includes(keyword)) {
      markUnsupported(keyword)
      continue
    }
    if (line.startsWith('Create ') || line.startsWith('Destroy ')) {
      markUnsupported(line.split(/\s+/)[0]?.toLowerCase() ?? line)
      continue
    }
    markUnsupported(keyword || 'unknown')
  }

  return { sequence: { actors, steps }, unsupportedSyntax: unsupported }
}

function extractMermaidBlocks(content: string): string[] {
  const lines = content.replace(/\r\n/g, '\n').split('\n')
  const blocks: string[] = []
  let fenceChar: string | null = null
  let fenceLength = 0
  let language = ''
  let buffer: string[] = []

  const flush = () => {
    if (language.toLowerCase() === 'mermaid') {
      blocks.push(buffer.join('\n'))
    }
    fenceChar = null
    fenceLength = 0
    language = ''
    buffer = []
  }

  for (const line of lines) {
    if (fenceChar === null) {
      const match = FENCE_PATTERN.exec(line)
      const marker = match?.[1]
      if (!marker) {
        continue
      }
      fenceChar = marker[0] ?? '`'
      fenceLength = marker.length
      language = match?.[2] ?? ''
      buffer = []
      continue
    }

    const trimmed = line.trim()
    if (
      trimmed.length >= fenceLength &&
      trimmed.split('').every((character) => character === fenceChar)
    ) {
      flush()
      continue
    }
    buffer.push(line)
  }

  if (fenceChar !== null && language.toLowerCase() === 'mermaid') {
    blocks.push(buffer.join('\n'))
  }

  return blocks
}

export function parseMermaidDiagram(source: string, index: number): AdrDiagramBlock {
  const lines = source.replace(/\r\n/g, '\n').split('\n')
  const firstContentLine = lines.map((line) => line.trim()).find((line) => line.length > 0)
  if (!firstContentLine || !/^sequenceDiagram\b/.test(firstContentLine)) {
    return {
      index,
      kind: 'other',
      source,
      supported: false,
      unsupportedSyntax: [],
      sequence: null,
    }
  }

  const { sequence, unsupportedSyntax } = parseSequenceDiagram(lines)
  return {
    index,
    kind: 'sequence',
    source,
    supported: unsupportedSyntax.length === 0,
    unsupportedSyntax,
    sequence,
  }
}

export function parseAdrDiagrams(content: string): AdrDiagramBlock[] {
  return extractMermaidBlocks(content).map((source, index) => parseMermaidDiagram(source, index))
}
