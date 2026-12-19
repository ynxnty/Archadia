import type { AdrDiagramBlock } from '@shared-contracts/domain'
import { useUIEnv } from '@/shared/config'
import { MermaidDiagram } from './MermaidDiagram'
import { SequenceDiagramSVG } from './SequenceDiagramSVG'

export interface AdrDiagramViewProps {
  block: AdrDiagramBlock
}

export function AdrDiagramView({ block }: AdrDiagramViewProps) {
  const { isDark } = useUIEnv()
  const useCustomSequence = block.kind === 'sequence' && block.supported && block.sequence !== null
  const title = block.kind === 'sequence' ? 'Sequence Diagram (Mermaid)' : 'Mermaid Diagram'
  const modeLabel = useCustomSequence ? 'Rendered from Markdown' : 'Rendered with Mermaid.js'

  return (
    <div
      data-testid={`adr-diagram-${block.index}`}
      data-renderer={useCustomSequence ? 'sequence-svg' : 'mermaid'}
      className={`rounded-xl border p-3.5 ${
        isDark ? 'bg-[#0A0F17] border-white/[0.06]' : 'bg-white border-slate-200'
      }`}
    >
      <div className="flex items-center justify-between gap-3 mb-2">
        <h3
          className={`text-[10px] font-semibold uppercase tracking-[0.08em] ${
            isDark ? 'text-slate-400' : 'text-slate-500'
          }`}
        >
          {title}
        </h3>
        <span className={`text-[9.5px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
          {modeLabel}
        </span>
      </div>
      {useCustomSequence && block.sequence ? (
        <SequenceDiagramSVG actors={block.sequence.actors} steps={block.sequence.steps} />
      ) : (
        <MermaidDiagram source={block.source} />
      )}
    </div>
  )
}

export interface AdrDiagramsProps {
  diagrams: readonly AdrDiagramBlock[]
}

export function AdrDiagrams({ diagrams }: AdrDiagramsProps) {
  if (diagrams.length === 0) {
    return null
  }
  return (
    <div className="space-y-3.5">
      {diagrams.map((diagram) => (
        <AdrDiagramView key={`${diagram.index}-${diagram.kind}`} block={diagram} />
      ))}
    </div>
  )
}
