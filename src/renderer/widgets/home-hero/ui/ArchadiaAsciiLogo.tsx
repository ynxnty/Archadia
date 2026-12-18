import { useMemo } from 'react'
import { useUIEnv } from '@/shared/config'

const ASCII_MATRIX_GLYPHS: Record<string, readonly string[]> = {
  A: ['  ###  ', ' ## ## ', '##   ##', '#######', '##   ##', '##   ##', '##   ##'],
  R: ['###### ', '##   ##', '##   ##', '###### ', '##  ## ', '##   ##', '##   ##'],
  C: [' ##### ', '##   ##', '##     ', '##     ', '##     ', '##   ##', ' ##### '],
  H: ['##   ##', '##   ##', '##   ##', '#######', '##   ##', '##   ##', '##   ##'],
  D: ['#####  ', '##  ## ', '##   ##', '##   ##', '##   ##', '##  ## ', '#####  '],
  I: ['#####', '  ## ', '  ## ', '  ## ', '  ## ', '  ## ', '#####'],
}

const ROW_CHARS = ['@', '#', '#', '%', '*', '+', '='] as const

export function ArchadiaAsciiLogo() {
  const { isDark, motionEnabled } = useUIEnv()

  const asciiLayout = useMemo(() => {
    const word = 'ARCHADIA'.split('')
    const rows = Array.from({ length: 7 }, () => '')
    for (const [idx, ch] of word.entries()) {
      const glyph = ASCII_MATRIX_GLYPHS[ch]
      if (!glyph) {
        continue
      }
      for (let r = 0; r < 7; r++) {
        const glyphRow = glyph[r]
        const current = rows[r]
        if (glyphRow === undefined || current === undefined) {
          continue
        }
        rows[r] = current + (idx > 0 ? '  ' : '') + glyphRow
      }
    }

    const cells: Array<{ r: number; c: number; ch: string; tier: number }> = []
    for (let r = 0; r < rows.length; r++) {
      const row = rows[r] ?? ''
      for (let c = 0; c < row.length; c++) {
        if (row[c] === '#') {
          const isTopEdge = r === 0 || rows[r - 1]?.[c] !== '#'
          cells.push({
            r,
            c,
            ch: isTopEdge ? '@' : (ROW_CHARS[r] ?? '#'),
            tier: isTopEdge ? 3 : r < 3 ? 2 : 1,
          })
        }
      }
    }
    return {
      cells,
      cols: rows[0]?.length ?? 0,
      rows: 7,
      cellW: 5.5,
      cellH: 6.8,
    }
  }, [])

  const totalW = asciiLayout.cols * asciiLayout.cellW
  const totalH = asciiLayout.rows * asciiLayout.cellH

  return (
    <div className="inline-flex flex-col items-center select-none">
      <svg
        role="img"
        aria-label="Archadia"
        viewBox={`0 0 ${totalW + 12} ${totalH + 10}`}
        className="w-[340px] sm:w-[475px] md:w-[545px] max-w-full h-auto block overflow-visible"
      >
        <defs>
          <linearGradient
            id="ascii-matrix-grad"
            gradientUnits="userSpaceOnUse"
            x1="0"
            y1="0"
            x2={totalW}
            y2={totalH}
          >
            {isDark ? (
              <>
                <stop offset="0%" stopColor="#FF9A47" />
                <stop offset="30%" stopColor="#F0F9FC" />
                <stop offset="68%" stopColor="#7CE7FF" />
                <stop offset="100%" stopColor="#2B8B84" />
              </>
            ) : (
              <>
                <stop offset="0%" stopColor="#D95F18" />
                <stop offset="30%" stopColor="#0F172A" />
                <stop offset="72%" stopColor="#243D78" />
                <stop offset="100%" stopColor="#2B8B84" />
              </>
            )}
          </linearGradient>

          <linearGradient
            id="ascii-matrix-sheen"
            gradientUnits="userSpaceOnUse"
            x1="-120"
            y1="0"
            x2="-20"
            y2="24"
          >
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
            <stop offset="50%" stopColor="#FFFFFF" stopOpacity={isDark ? '0.95' : '0.82'} />
            <stop offset="100%" stopColor="#7CE7FF" stopOpacity="0" />
            {motionEnabled && (
              <>
                <animate
                  attributeName="x1"
                  values={`-120; ${totalW + 60}; ${totalW + 60}`}
                  keyTimes="0; 0.62; 1"
                  dur="4.2s"
                  repeatCount="indefinite"
                />
                <animate
                  attributeName="x2"
                  values={`-20; ${totalW + 160}; ${totalW + 160}`}
                  keyTimes="0; 0.62; 1"
                  dur="4.2s"
                  repeatCount="indefinite"
                />
              </>
            )}
          </linearGradient>
        </defs>

        <g transform="translate(6, 9)">
          <g transform="translate(0.75, 0.95)" opacity={isDark ? 0.45 : 0.14}>
            {asciiLayout.cells.map((cell) => (
              <text
                key={`dp-${cell.r}-${cell.c}`}
                x={cell.c * asciiLayout.cellW + asciiLayout.cellW / 2}
                y={cell.r * asciiLayout.cellH}
                textAnchor="middle"
                fill={isDark ? '#020408' : '#243D78'}
                className="text-[7.2px] font-bold"
              >
                {cell.ch}
              </text>
            ))}
          </g>

          {asciiLayout.cells.map((cell) => (
            <text
              key={`${cell.r}-${cell.c}`}
              x={cell.c * asciiLayout.cellW + asciiLayout.cellW / 2}
              y={cell.r * asciiLayout.cellH}
              textAnchor="middle"
              fill="url(#ascii-matrix-grad)"
              fillOpacity={cell.tier === 3 ? 1 : cell.tier === 2 ? 0.9 : 0.78}
              className="text-[7.2px] font-bold"
            >
              {cell.ch}
            </text>
          ))}

          {motionEnabled &&
            asciiLayout.cells.map((cell) => (
              <text
                key={`sh-${cell.r}-${cell.c}`}
                x={cell.c * asciiLayout.cellW + asciiLayout.cellW / 2}
                y={cell.r * asciiLayout.cellH}
                textAnchor="middle"
                fill="url(#ascii-matrix-sheen)"
                className="text-[7.2px] font-bold"
              >
                {cell.ch}
              </text>
            ))}
        </g>
      </svg>
    </div>
  )
}
