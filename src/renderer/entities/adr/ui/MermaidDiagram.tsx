import { useEffect, useId, useState } from 'react'
import { useUIEnv } from '@/shared/config'

let renderQueue: Promise<void> = Promise.resolve()

function themeVariables(isDark: boolean): Record<string, string> {
  if (isDark) {
    return {
      background: 'transparent',
      mainBkg: '#0A0F16',
      primaryColor: '#0A0F16',
      primaryBorderColor: '#2B8B84',
      primaryTextColor: '#E2F3F8',
      lineColor: '#BBE9F4',
      secondaryColor: '#121E2C',
      tertiaryColor: '#080C12',
      textColor: '#E2F3F8',
      actorBkg: '#0A0F16',
      actorBorder: '#2B8B84',
      actorTextColor: '#F0F9FC',
      signalColor: '#BBE9F4',
      signalTextColor: '#E2F3F8',
      labelBoxBkgColor: '#030508',
      labelBoxBorderColor: '#243D78',
      labelTextColor: '#E2F3F8',
      noteBkgColor: '#121E2C',
      noteTextColor: '#E2F3F8',
      noteBorderColor: '#2B8B84',
    }
  }
  return {
    background: 'transparent',
    mainBkg: '#FFFFFF',
    primaryColor: '#FFFFFF',
    primaryBorderColor: '#CBD5E1',
    primaryTextColor: '#1E293B',
    lineColor: '#2B8B84',
    secondaryColor: '#F8FAFC',
    tertiaryColor: '#F1F5F9',
    textColor: '#1E293B',
    actorBkg: '#FFFFFF',
    actorBorder: '#CBD5E1',
    actorTextColor: '#0F172A',
    signalColor: '#2B8B84',
    signalTextColor: '#1E293B',
    labelBoxBkgColor: '#F8FAFC',
    labelBoxBorderColor: '#E2E8F0',
    labelTextColor: '#1E293B',
    noteBkgColor: '#F8FAFC',
    noteTextColor: '#1E293B',
    noteBorderColor: '#CBD5E1',
  }
}

async function renderMermaidSvg(id: string, source: string, isDark: boolean): Promise<string> {
  let result = ''
  const task = renderQueue.then(async () => {
    const mermaid = (await import('mermaid')).default
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: 'strict',
      theme: 'base',
      themeVariables: themeVariables(isDark),
      fontFamily: 'inherit',
    })
    const rendered = await mermaid.render(id, source)
    result = rendered.svg
  })
  renderQueue = task.then(
    () => undefined,
    () => undefined,
  )
  await task
  return result
}

export interface MermaidDiagramProps {
  source: string
}

export function MermaidDiagram({ source }: MermaidDiagramProps) {
  const { isDark } = useUIEnv()
  const [svg, setSvg] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)
  const rawId = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const renderId = `archadia-mermaid-${rawId}`

  useEffect(() => {
    let cancelled = false
    setFailed(false)
    renderMermaidSvg(renderId, source, isDark)
      .then((rendered) => {
        if (!cancelled) {
          setSvg(rendered)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setFailed(true)
          setSvg(null)
        }
      })
    return () => {
      cancelled = true
    }
  }, [renderId, source, isDark])

  if (failed) {
    return (
      <div
        role="status"
        data-testid="mermaid-diagram-fallback"
        className={`rounded-xl border p-3 text-[10.5px] ${
          isDark
            ? 'bg-amber-500/10 border-amber-400/30 text-amber-200'
            : 'bg-amber-50 border-amber-200 text-amber-900'
        }`}
      >
        Mermaid.js could not render this diagram.
      </div>
    )
  }

  if (svg === null) {
    return (
      <div
        data-testid="mermaid-diagram-loading"
        className={`text-[10.5px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}
      >
        Rendering diagram…
      </div>
    )
  }

  return (
    <div
      data-testid="mermaid-diagram"
      className="adr-mermaid-diagram w-full overflow-x-auto [&_svg]:max-w-full [&_svg]:h-auto"
      // Mermaid returns a sanitized SVG string under securityLevel: strict.
      // biome-ignore lint/security/noDangerouslySetInnerHtml: Mermaid output is sanitized with strict security level.
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  )
}
