export const EMBLEM_COLS = 64
export const EMBLEM_ROWS = 29
export const EMBLEM_ASCII_RAMP = '.:+*#%@▓█'

type Rgb = readonly [number, number, number]
type Point2D = readonly [number, number]

interface RibbonPoint {
  pos: Point2D
  color: Rgb
}

interface RibbonLayer {
  layer: number
  width: number
  points: readonly RibbonPoint[]
}

// Layered 3D-beveled ribbon segments matching the folded 'A' app icon.
const EMBLEM_RIBBON_LAYERS: readonly RibbonLayer[] = [
  // Layer 0 (Back): Cobalt under-arch & right wing loop
  {
    layer: 0,
    width: 0.088,
    points: [
      { pos: [-0.56, 0.24], color: [24, 134, 210] },
      { pos: [-0.22, 0.07], color: [20, 118, 198] },
      { pos: [0.06, 0.13], color: [17, 104, 182] },
      { pos: [0.22, 0.3], color: [18, 112, 192] },
      { pos: [0.33, 0.6], color: [20, 122, 204] },
      { pos: [0.76, 0.88], color: [18, 132, 218] },
      { pos: [0.57, 0.24], color: [64, 152, 216] },
    ],
  },
  // Layer 1 (Mid): Upper-left orange diamond fold crossing under center to right shoulder
  {
    layer: 1,
    width: 0.092,
    points: [
      { pos: [0.0, -0.88], color: [255, 102, 34] },
      { pos: [-0.34, -0.46], color: [255, 110, 40] },
      { pos: [0.0, -0.06], color: [238, 96, 42] },
      { pos: [0.57, 0.24], color: [206, 124, 96] },
    ],
  },
  // Layer 2 (Front): Upper-right orange-gold ribbon sweeping over center into left cyan wing & center bridge
  {
    layer: 2,
    width: 0.094,
    points: [
      { pos: [0.0, -0.88], color: [255, 116, 38] },
      { pos: [0.34, -0.46], color: [255, 154, 46] },
      { pos: [0.0, -0.06], color: [235, 182, 122] },
      { pos: [-0.57, 0.24], color: [86, 218, 242] },
      { pos: [-0.76, 0.88], color: [28, 188, 236] },
      { pos: [-0.33, 0.6], color: [42, 204, 236] },
      { pos: [-0.18, 0.28], color: [98, 204, 216] },
      { pos: [0.19, 0.06], color: [218, 158, 112] },
      { pos: [0.57, 0.24], color: [112, 168, 214] },
    ],
  },
]

interface BestSegment {
  dist: number
  side: number
  normX: number
  normY: number
  layer: number
  rgb: Rgb
}

export interface EmblemCell {
  dist: number
  side: number
  normX: number
  normY: number
  layer: number
  rgb: Rgb
  nx: number
  ny: number
  occlusion: number
}

export function precomputeEmblemGrid(): Array<EmblemCell | null> {
  const cells = new Array<EmblemCell | null>(EMBLEM_COLS * EMBLEM_ROWS).fill(null)

  for (let r = 0; r < EMBLEM_ROWS; r++) {
    const ny = (r / (EMBLEM_ROWS - 1)) * 2.04 - 1.02
    for (let c = 0; c < EMBLEM_COLS; c++) {
      const nx = ((c / (EMBLEM_COLS - 1)) * 2.04 - 1.02) * 1.04

      // Track hits per layer so higher layers cast subtle occlusion shadows onto lower layers.
      let topHit: EmblemCell | null = null
      let upperLayerMinDist = 999

      for (let lIdx = EMBLEM_RIBBON_LAYERS.length - 1; lIdx >= 0; lIdx--) {
        const ribbon = EMBLEM_RIBBON_LAYERS[lIdx]
        if (!ribbon) {
          continue
        }
        const pts = ribbon.points
        let bestSeg: BestSegment | null = null

        for (let i = 1; i < pts.length; i++) {
          const a = pts[i - 1]
          const b = pts[i]
          if (!a || !b) {
            continue
          }
          const vx = b.pos[0] - a.pos[0]
          const vy = b.pos[1] - a.pos[1]
          const len2 = vx * vx + vy * vy
          if (len2 < 1e-6) {
            continue
          }

          const t = Math.max(0, Math.min(1, ((nx - a.pos[0]) * vx + (ny - a.pos[1]) * vy) / len2))
          const cx = a.pos[0] + t * vx
          const cy = a.pos[1] + t * vy
          const dx = nx - cx
          const dy = ny - cy
          const dist = Math.hypot(dx, dy)

          if (dist <= ribbon.width && (!bestSeg || dist < bestSeg.dist)) {
            const len = Math.sqrt(len2)
            const normX = -vy / len
            const normY = vx / len
            const side = (dx * normX + dy * normY) / ribbon.width // -1..1 across ribbon bevel
            const cA = a.color
            const cB = b.color
            bestSeg = {
              dist,
              side,
              normX,
              normY,
              layer: ribbon.layer,
              rgb: [
                cA[0] + (cB[0] - cA[0]) * t,
                cA[1] + (cB[1] - cA[1]) * t,
                cA[2] + (cB[2] - cA[2]) * t,
              ],
            }
          }
        }

        if (bestSeg && !topHit) {
          topHit = {
            ...bestSeg,
            nx,
            ny,
            occlusion: upperLayerMinDist < ribbon.width * 1.65 ? 0.58 : 1.0,
          }
        }

        // Measure proximity to this upper layer for lower-layer fold shadow.
        for (let i = 1; i < pts.length; i++) {
          const a = pts[i - 1]
          const b = pts[i]
          if (!a || !b) {
            continue
          }
          const vx = b.pos[0] - a.pos[0]
          const vy = b.pos[1] - a.pos[1]
          const len2 = vx * vx + vy * vy
          if (len2 < 1e-6) {
            continue
          }
          const t = Math.max(0, Math.min(1, ((nx - a.pos[0]) * vx + (ny - a.pos[1]) * vy) / len2))
          const d = Math.hypot(nx - (a.pos[0] + t * vx), ny - (a.pos[1] + t * vy))
          if (d < upperLayerMinDist) {
            upperLayerMinDist = d
          }
        }
      }

      if (topHit) {
        cells[r * EMBLEM_COLS + c] = topHit
      }
    }
  }
  return cells
}

export const EMBLEM_GRID_CELLS = precomputeEmblemGrid()

export interface EmblemPointer {
  x: number
  y: number
  active: boolean
}

export interface EmblemRenderedCell {
  key: string
  ch: string
  color: string
  glow: boolean
}

export interface EmblemRenderedRow {
  key: string
  cells: Array<EmblemRenderedCell | null>
}

export type EmblemRenderedRows = EmblemRenderedRow[]

export interface RenderEmblemRowsOptions {
  phase: number
  isDark: boolean
  motionEnabled: boolean
  pointer?: EmblemPointer
}

const INACTIVE_POINTER: EmblemPointer = { x: 0, y: 0, active: false }

export function renderEmblemRows({
  phase,
  isDark,
  motionEnabled,
  pointer = INACTIVE_POINTER,
}: RenderEmblemRowsOptions): EmblemRenderedRows {
  const sweepProgress = phase < 0.78 ? phase / 0.78 : 1.0
  const sweepCenter = -1.6 + sweepProgress * 3.2

  const lightAngle = phase * Math.PI * 2
  const lx = Math.cos(lightAngle) * 0.65 + (pointer.active ? pointer.x * 0.5 : -0.35)
  const ly = Math.sin(lightAngle) * 0.45 + (pointer.active ? pointer.y * 0.5 : -0.55)

  const outRows: EmblemRenderedRows = []
  for (let r = 0; r < EMBLEM_ROWS; r++) {
    const rowCells: Array<EmblemRenderedCell | null> = []
    for (let c = 0; c < EMBLEM_COLS; c++) {
      const cell = EMBLEM_GRID_CELLS[r * EMBLEM_COLS + c]
      if (!cell) {
        rowCells.push(null)
        continue
      }

      const bevelSign = cell.side >= 0 ? 1 : -1
      const fnx = cell.normX * bevelSign
      const fny = cell.normY * bevelSign
      const bevelDot = Math.max(0, fnx * lx + fny * ly)
      const isRidge = Math.abs(cell.side) < 0.19
      const baseShade = (cell.side < 0 ? 1.06 : 0.78) * cell.occlusion

      const diagCoord = cell.nx * 0.76 + cell.ny * 0.58
      const bandDist = Math.abs(diagCoord - sweepCenter)
      const bandSheen = motionEnabled
        ? Math.max(0, 1 - bandDist / 0.36) ** 2.4 * (0.55 + 0.45 * bevelDot)
        : 0
      const ptrSheen = pointer.active
        ? Math.max(0, 1 - Math.hypot(cell.nx - pointer.x, cell.ny - pointer.y) / 0.65) ** 2.2 * 0.55
        : 0

      const ridgeGlint = isRidge ? 0.16 + bandSheen * 0.35 : 0
      const specular = Math.min(1, bandSheen + ptrSheen + ridgeGlint + bevelDot * 0.16)

      const lum = Math.min(1, Math.max(0.14, baseShade * 0.66 + specular * 0.55))
      const charIdx = Math.min(
        EMBLEM_ASCII_RAMP.length - 1,
        Math.max(1, Math.floor(lum * EMBLEM_ASCII_RAMP.length)),
      )
      const ch =
        specular > 0.74
          ? '█'
          : isRidge && specular > 0.42
            ? '▓'
            : (EMBLEM_ASCII_RAMP[charIdx] ?? '.')

      const contrastBoost = isDark ? 1.05 : 0.92
      const sheenMix = Math.min(0.88, specular * (isDark ? 0.85 : 0.68))
      const rr = Math.min(
        255,
        Math.round(cell.rgb[0] * baseShade * contrastBoost * (1 - sheenMix) + 255 * sheenMix),
      )
      const gg = Math.min(
        255,
        Math.round(cell.rgb[1] * baseShade * contrastBoost * (1 - sheenMix) + 252 * sheenMix),
      )
      const bb = Math.min(
        255,
        Math.round(cell.rgb[2] * baseShade * contrastBoost * (1 - sheenMix) + 255 * sheenMix),
      )

      rowCells.push({
        key: `${r}:${c}`,
        ch,
        color: `rgb(${rr},${gg},${bb})`,
        glow: specular > 0.62,
      })
    }
    outRows.push({ key: `${r}`, cells: rowCells })
  }
  return outRows
}
