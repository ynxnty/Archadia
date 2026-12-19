export const ADR_DIRECTORY_CANDIDATES = [
  'docs/adr',
  'docs/adrs',
  'docs/decisions',
  'docs/architecture/decisions',
  'adr',
] as const

export const ADR_FORMATS = ['madr', 'nygard', 'unparsed'] as const

export type AdrFormat = (typeof ADR_FORMATS)[number]

export interface AdrConsequences {
  positive: string[]
  tradeoffs: string[]
}

export interface AdrParsedDocument {
  title: string
  status: string | null
  date: string | null
  format: AdrFormat
  parsed: boolean
  components: string[]
  context: string | null
  decision: string | null
  consequences: AdrConsequences
  diagrams: AdrDiagramBlock[]
}

export interface AdrSequenceActor {
  id: string
  label: string
}

export interface AdrSequenceStep {
  from: string
  to: string
  label: string
}

export interface AdrSequenceDiagram {
  actors: AdrSequenceActor[]
  steps: AdrSequenceStep[]
}

export type AdrDiagramKind = 'sequence' | 'other'

export interface AdrDiagramBlock {
  index: number
  kind: AdrDiagramKind
  source: string
  supported: boolean
  unsupportedSyntax: string[]
  sequence: AdrSequenceDiagram | null
}

export interface AdrComponentWarning {
  code: 'UNKNOWN_COMPONENT_ID'
  componentId: string
  message: string
}

export interface AdrLinkedComponent {
  componentId: string
  title: string
  statement: string
  parent: string | null
  external: boolean
}

export interface AdrComponentsResult {
  workspaceId: string
  adrId: string
  components: AdrLinkedComponent[]
  warnings: AdrComponentWarning[]
}

export interface ComponentAdrsResult {
  workspaceId: string
  componentId: string
  adrs: AdrSummary[]
}

export interface AdrSummary {
  id: string
  number: number
  fileName: string
  filePath: string
  title: string
  status: string | null
  date: string | null
  format: AdrFormat
  parsed: boolean
  components: string[]
  componentWarnings: AdrComponentWarning[]
}

export interface AdrDetail extends AdrSummary {
  content: string
  context: string | null
  decision: string | null
  consequences: AdrConsequences
  diagrams: AdrDiagramBlock[]
}

export interface AdrListResult {
  workspaceId: string
  directory: string | null
  adrs: AdrSummary[]
}

export interface AdrDirectoryInfo {
  workspaceId: string
  configuredDirectory: string | null
  detectedDirectory: string | null
  directory: string | null
}
