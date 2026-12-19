import type { ReactNode } from 'react'
import { useUIEnv } from '@/shared/config'

export interface MarkdownDocumentProps {
  content: string
}

function renderInline(text: string): ReactNode[] {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g)
  return parts
    .filter((part) => part.length > 0)
    .map((part) => {
      if (part.startsWith('`') && part.endsWith('`')) {
        return (
          <code key={part} className="px-1 py-0.5 rounded bg-slate-500/15 font-mono text-[0.95em]">
            {part.slice(1, -1)}
          </code>
        )
      }
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={part}>{part.slice(2, -2)}</strong>
      }
      return <span key={part}>{part}</span>
    })
}

export function MarkdownDocument({ content }: MarkdownDocumentProps) {
  const { isDark } = useUIEnv()
  const lines = content.replace(/\r\n/g, '\n').split('\n')
  const blocks: ReactNode[] = []
  let paragraph: string[] = []
  let listItems: string[] = []
  let codeLines: string[] | null = null

  const flushParagraph = () => {
    if (paragraph.length === 0) {
      return
    }
    const text = paragraph.join('\n')
    blocks.push(
      <p
        key={`p-${blocks.length}`}
        className={`text-[11.5px] leading-relaxed whitespace-pre-line ${
          isDark ? 'text-[#D6EEF5]' : 'text-slate-700'
        }`}
      >
        {renderInline(text)}
      </p>,
    )
    paragraph = []
  }

  const flushList = () => {
    if (listItems.length === 0) {
      return
    }
    blocks.push(
      <ul
        key={`ul-${blocks.length}`}
        className={`list-disc pl-5 space-y-1 text-[11.5px] leading-relaxed ${
          isDark ? 'text-[#D6EEF5]' : 'text-slate-700'
        }`}
      >
        {listItems.map((item) => (
          <li key={item}>{renderInline(item)}</li>
        ))}
      </ul>,
    )
    listItems = []
  }

  for (const line of lines) {
    if (/^\s*```/.test(line)) {
      if (codeLines === null) {
        flushParagraph()
        flushList()
        codeLines = []
      } else {
        blocks.push(
          <pre
            key={`pre-${blocks.length}`}
            className={`rounded-xl border p-3 text-[10.5px] leading-relaxed overflow-x-auto ${
              isDark
                ? 'bg-[#05080D] border-white/[0.07] text-[#C8E4EE]'
                : 'bg-slate-50 border-slate-200 text-slate-700'
            }`}
          >
            <code>{codeLines.join('\n')}</code>
          </pre>,
        )
        codeLines = null
      }
      continue
    }
    if (codeLines !== null) {
      codeLines.push(line)
      continue
    }

    const heading = /^(#{1,4})\s+(.+?)\s*#*\s*$/.exec(line)
    if (heading?.[1] && heading[2]) {
      flushParagraph()
      flushList()
      const level = heading[1].length
      const className =
        level <= 2
          ? `text-[14px] font-bold tracking-[-0.02em] mt-3 ${
              isDark ? 'text-slate-100' : 'text-slate-900'
            }`
          : `text-[11.5px] font-bold mt-2 ${isDark ? 'text-slate-200' : 'text-slate-800'}`
      blocks.push(
        <div key={`h-${blocks.length}`} className={className}>
          {renderInline(heading[2])}
        </div>,
      )
      continue
    }

    const listItem = /^\s*(?:[-*+]|\d+\.)\s+(.+)$/.exec(line)
    if (listItem?.[1]) {
      flushParagraph()
      listItems.push(listItem[1])
      continue
    }

    if (line.trim().length === 0) {
      flushParagraph()
      flushList()
      continue
    }

    flushList()
    paragraph.push(line)
  }

  flushParagraph()
  flushList()
  if (codeLines !== null) {
    blocks.push(
      <pre
        key={`pre-${blocks.length}`}
        className={`rounded-xl border p-3 text-[10.5px] leading-relaxed overflow-x-auto ${
          isDark
            ? 'bg-[#05080D] border-white/[0.07] text-[#C8E4EE]'
            : 'bg-slate-50 border-slate-200'
        }`}
      >
        <code>{codeLines.join('\n')}</code>
      </pre>,
    )
  }

  return <div className="space-y-2.5 break-words">{blocks}</div>
}
