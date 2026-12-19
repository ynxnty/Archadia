import type { AdrConsequences, AdrFormat, AdrParsedDocument } from '@shared-contracts/domain'
import { parseAdrDiagrams } from './mermaid'

export interface AdrDocumentInput {
  readonly fileName: string
  readonly content: string
}

interface Heading {
  readonly level: number
  readonly title: string
  readonly normalized: string
  readonly startIndex: number
  readonly endIndex: number
}

interface FrontmatterResult {
  readonly present: boolean
  readonly body: string
  readonly status: string | null
  readonly date: string | null
  readonly components: string[]
  readonly hasMadrKey: boolean
}

const CONTEXT_HEADINGS = new Set([
  'context',
  'context and problem statement',
  'background',
  'コンテキスト',
  '背景',
  '状況',
  '文脈',
])
const DECISION_HEADINGS = new Set(['decision', 'decision outcome', '決定', '判断', '決定内容'])
const CONSEQUENCES_HEADINGS = new Set([
  'consequences',
  'consequences and tradeoffs',
  'consequences and trade-offs',
  '結果',
  '影響',
  '帰結',
  '結果とトレードオフ',
])
const POSITIVE_HEADINGS = new Set([
  'positive',
  'positive consequences',
  'positive aspects',
  'good because',
  'good',
  'メリット',
  '良い影響',
  'ポジティブ',
  '肯定',
])
const NEGATIVE_HEADINGS = new Set([
  'negative',
  'negative consequences',
  'negative aspects',
  'bad because',
  'bad',
  'tradeoffs',
  'trade-offs',
  'tradeoffs and risks',
  'デメリット',
  'トレードオフ',
  '悪い影響',
  'ネガティブ',
  '負の影響',
])
const MADR_HEADINGS = new Set([
  'context and problem statement',
  'decision drivers',
  'considered options',
  'decision outcome',
  'positive consequences',
  'negative consequences',
  'confirmation',
  'pros and cons of the options',
  'pros and cons of the options',
])
const MADR_FRONTMATTER_KEYS = new Set(['deciders', 'consulted', 'informed', 'decision drivers'])

function normalizeHeadingTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/[*_`#]/g, '')
    .replace(/[:：]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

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

function parseInlineList(value: string): string[] {
  const trimmed = value.trim()
  if (!trimmed.startsWith('[') || !trimmed.endsWith(']')) {
    return []
  }
  const inner = trimmed.slice(1, -1).trim()
  if (!inner) {
    return []
  }
  return inner
    .split(',')
    .map((entry) => stripQuotes(entry))
    .filter((entry) => entry.length > 0)
}

function parseFrontmatter(content: string): FrontmatterResult {
  const lines = content.replace(/\r\n/g, '\n').split('\n')
  if (lines[0]?.trim() !== '---') {
    return {
      present: false,
      body: content,
      status: null,
      date: null,
      components: [],
      hasMadrKey: false,
    }
  }

  let closingIndex = -1
  for (let index = 1; index < lines.length; index += 1) {
    if (lines[index]?.trim() === '---') {
      closingIndex = index
      break
    }
  }
  if (closingIndex === -1) {
    return {
      present: false,
      body: content,
      status: null,
      date: null,
      components: [],
      hasMadrKey: false,
    }
  }

  let status: string | null = null
  let date: string | null = null
  const components: string[] = []
  let pendingListKey: string | null = null
  let hasMadrKey = false

  for (const line of lines.slice(1, closingIndex)) {
    const trimmed = line.trim()
    if (pendingListKey === 'components' && trimmed.startsWith('-')) {
      const item = stripQuotes(trimmed.slice(1).trim())
      if (item) {
        components.push(item)
      }
      continue
    }
    pendingListKey = null
    if (!trimmed || trimmed.startsWith('#')) {
      continue
    }
    const match = /^([A-Za-z0-9_-]+)\s*:\s*(.*)$/.exec(trimmed)
    if (!match?.[1]) {
      continue
    }
    const key = match[1].toLowerCase()
    const value = match[2]?.trim() ?? ''
    if (MADR_FRONTMATTER_KEYS.has(key)) {
      hasMadrKey = true
    }
    if (key === 'status') {
      const parsed = stripQuotes(value)
      status = parsed.length > 0 ? parsed : null
    } else if (key === 'date') {
      const parsed = stripQuotes(value)
      date = parsed.length > 0 ? parsed : null
    } else if (key === 'components') {
      if (value.length === 0) {
        pendingListKey = 'components'
      } else {
        components.push(...parseInlineList(value))
      }
    }
  }

  return {
    present: true,
    body: lines.slice(closingIndex + 1).join('\n'),
    status,
    date,
    components,
    hasMadrKey,
  }
}

function findBodyMetadataLine(body: string, labels: readonly string[]): string | null {
  const labelPattern = labels.join('|')
  const pattern = new RegExp(
    `^\\s*(?:[-*+]\\s+)?(?:\\*\\*)?(?:${labelPattern})(?:\\*\\*)?\\s*[:：]\\s*(.+?)\\s*$`,
    'im',
  )
  const match = pattern.exec(body)
  if (!match?.[1]) {
    return null
  }
  const value = stripQuotes(match[1].replace(/\*\*/g, '').trim())
  return value.length > 0 ? value : null
}

function parseTitle(body: string, fileName: string): string {
  const lines = body.split('\n')
  let inFence = false
  for (const line of lines) {
    if (/^\s*(```|~~~)/.test(line)) {
      inFence = !inFence
      continue
    }
    if (inFence) {
      continue
    }
    const match = /^#\s+(.+?)\s*#*\s*$/.exec(line)
    if (match?.[1]) {
      return match[1].trim()
    }
  }
  return fileName.replace(/\.md$/i, '')
}

function parseHeadings(body: string): Heading[] {
  const lines = body.split('\n')
  const rawHeadings: Array<{ level: number; title: string; normalized: string; index: number }> = []
  let inFence = false

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index] ?? ''
    if (/^\s*(```|~~~)/.test(line)) {
      inFence = !inFence
      continue
    }
    if (inFence) {
      continue
    }
    const match = /^(#{1,6})\s+(.+?)\s*#*\s*$/.exec(line)
    if (!match?.[1] || !match[2]) {
      continue
    }
    const title = match[2].trim()
    rawHeadings.push({
      level: match[1].length,
      title,
      normalized: normalizeHeadingTitle(title),
      index,
    })
  }

  return rawHeadings.map((heading, position) => {
    let endIndex = lines.length
    for (let next = position + 1; next < rawHeadings.length; next += 1) {
      const candidate = rawHeadings[next]
      if (candidate && candidate.level <= heading.level) {
        endIndex = candidate.index
        break
      }
    }
    return { ...heading, startIndex: heading.index, endIndex }
  })
}

function sectionContent(
  body: string,
  heading: Heading | undefined,
  headings: readonly Heading[] = [],
  stopBeforeConsequences = false,
): string | null {
  if (!heading) {
    return null
  }
  let endIndex = heading.endIndex
  if (stopBeforeConsequences) {
    const nextConsequenceHeading = headings.find(
      (candidate) =>
        candidate.startIndex > heading.startIndex &&
        candidate.startIndex < endIndex &&
        (CONSEQUENCES_HEADINGS.has(candidate.normalized) ||
          POSITIVE_HEADINGS.has(candidate.normalized) ||
          NEGATIVE_HEADINGS.has(candidate.normalized)),
    )
    if (nextConsequenceHeading) {
      endIndex = nextConsequenceHeading.startIndex
    }
  }
  const lines = body.split('\n')
  const content = lines
    .slice(heading.startIndex + 1, endIndex)
    .join('\n')
    .trim()
  return content.length > 0 ? content : null
}

function extractListItems(content: string): string[] {
  const items: string[] = []
  const lines = content.split('\n')
  let current: string | null = null
  const flush = () => {
    if (current !== null) {
      const trimmed = current.trim()
      if (trimmed.length > 0) {
        items.push(trimmed)
      }
      current = null
    }
  }

  for (const line of lines) {
    const bullet = /^\s*(?:[-*+]|\d+\.)\s+(.+)$/.exec(line)
    if (bullet?.[1]) {
      flush()
      current = bullet[1].trim()
      continue
    }
    if (current !== null) {
      if (line.trim().length === 0) {
        flush()
      } else if (/^\s+/.test(line)) {
        current = `${current} ${line.trim()}`
      } else {
        flush()
        const heading = /^#{1,6}\s+/.test(line)
        if (!heading) {
          current = line.trim()
        }
      }
    } else if (line.trim().length > 0 && !/^#{1,6}\s+/.test(line)) {
      current = line.trim()
    }
  }
  flush()

  if (items.length > 0) {
    return items
  }
  const trimmed = content.trim()
  return trimmed.length > 0 ? [trimmed] : []
}

function extractConsequences(
  body: string,
  consequencesHeading: Heading | undefined,
  positiveHeadings: readonly Heading[],
  negativeHeadings: readonly Heading[],
): AdrConsequences {
  if (positiveHeadings.length > 0 || negativeHeadings.length > 0) {
    const positive = positiveHeadings.flatMap((heading) =>
      extractListItems(sectionContent(body, heading) ?? ''),
    )
    const tradeoffs = negativeHeadings.flatMap((heading) =>
      extractListItems(sectionContent(body, heading) ?? ''),
    )
    return { positive, tradeoffs }
  }

  const content = sectionContent(body, consequencesHeading) ?? ''
  const items = extractListItems(content)
  const positive: string[] = []
  const tradeoffs: string[] = []
  const fallback: string[] = []
  let classified = false

  for (const item of items) {
    const lowered = item.toLowerCase()
    if (/^(?:good\b|positive\b|pro\b)/.test(lowered)) {
      positive.push(item)
      classified = true
    } else if (/^(?:bad\b|negative\b|con\b|trade-?offs?\b)/.test(lowered)) {
      tradeoffs.push(item)
      classified = true
    } else {
      fallback.push(item)
    }
  }

  if (classified) {
    return { positive: [...positive, ...fallback], tradeoffs }
  }
  return { positive: fallback, tradeoffs: [] }
}

function detectFormat(
  headings: Heading[],
  frontmatter: FrontmatterResult,
  hasPositiveOrNegativeHeading: boolean,
  hasGoodBadMarkers: boolean,
  parsed: boolean,
): AdrFormat {
  if (!parsed) {
    return 'unparsed'
  }
  const normalizedHeadings = headings.map((heading) => heading.normalized)
  const hasMadrHeading = normalizedHeadings.some((title) => MADR_HEADINGS.has(title))
  if (
    hasMadrHeading ||
    hasGoodBadMarkers ||
    hasPositiveOrNegativeHeading ||
    frontmatter.hasMadrKey
  ) {
    return 'madr'
  }
  return 'nygard'
}

export function parseAdrDocument(input: AdrDocumentInput): AdrParsedDocument {
  const frontmatter = parseFrontmatter(input.content)
  const body = frontmatter.body
  const title = parseTitle(body, input.fileName)
  const headings = parseHeadings(body)

  const contextHeading = headings.find((heading) => CONTEXT_HEADINGS.has(heading.normalized))
  const decisionHeading = headings.find((heading) => DECISION_HEADINGS.has(heading.normalized))
  const consequencesHeading = headings.find((heading) =>
    CONSEQUENCES_HEADINGS.has(heading.normalized),
  )
  const positiveHeadings = headings.filter((heading) => POSITIVE_HEADINGS.has(heading.normalized))
  const negativeHeadings = headings.filter((heading) => NEGATIVE_HEADINGS.has(heading.normalized))

  const context = sectionContent(body, contextHeading)
  const decision = sectionContent(body, decisionHeading, headings, true)
  const consequences = extractConsequences(
    body,
    consequencesHeading,
    positiveHeadings,
    negativeHeadings,
  )
  const hasConsequences = Boolean(
    consequencesHeading || positiveHeadings.length > 0 || negativeHeadings.length > 0,
  )
  const parsed = Boolean(context && decision && hasConsequences)

  const status = frontmatter.status ?? findBodyMetadataLine(body, ['status', '状態'])
  const date = frontmatter.date ?? findBodyMetadataLine(body, ['date', '日付'])

  if (!parsed) {
    return {
      title,
      status,
      date,
      format: 'unparsed',
      parsed: false,
      components: frontmatter.components,
      context: null,
      decision: null,
      consequences: { positive: [], tradeoffs: [] },
      diagrams: parseAdrDiagrams(input.content),
    }
  }

  const consequencesText =
    sectionContent(body, consequencesHeading) ??
    sectionContent(body, positiveHeadings[0]) ??
    sectionContent(body, negativeHeadings[0]) ??
    ''
  const hasGoodBadMarkers = /^\s*(?:[-*+]|\d+\.)\s+(?:good\b|bad\b)/im.test(consequencesText)
  const format = detectFormat(
    headings,
    frontmatter,
    positiveHeadings.length > 0 || negativeHeadings.length > 0,
    hasGoodBadMarkers,
    parsed,
  )

  return {
    title,
    status,
    date,
    format,
    parsed: true,
    components: frontmatter.components,
    context,
    decision,
    consequences,
    diagrams: parseAdrDiagrams(input.content),
  }
}

export function parseAdrDocuments(documents: readonly AdrDocumentInput[]): AdrParsedDocument[] {
  return documents.map(parseAdrDocument)
}
