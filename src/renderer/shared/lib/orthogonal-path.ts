export interface OrthogonalPoint {
  x: number
  y: number
}

export interface OrthogonalPath {
  pathD: string
  points: OrthogonalPoint[]
}

export function buildOrthogonalPath(
  source: OrthogonalPoint,
  target: OrthogonalPoint,
  channelRatio = 0.5,
  radius = 8,
): OrthogonalPath {
  const { x: x1, y: y1 } = source
  const { x: x2, y: y2 } = target
  const dy = y2 - y1
  const dx = x2 - x1

  if (Math.abs(dy) < 2) {
    return {
      pathD: `M ${x1} ${y1} L ${x2} ${y2}`,
      points: [source, target],
    }
  }

  const midX = x1 + dx * channelRatio
  const signY = dy > 0 ? 1 : -1
  const signX1 = midX >= x1 ? 1 : -1
  const signX2 = x2 >= midX ? 1 : -1
  const r = Math.min(radius, Math.abs(dy) / 2, Math.abs(midX - x1) / 2, Math.abs(x2 - midX) / 2)

  return {
    pathD: [
      `M ${x1} ${y1}`,
      `L ${midX - signX1 * r} ${y1}`,
      `Q ${midX} ${y1} ${midX} ${y1 + signY * r}`,
      `L ${midX} ${y2 - signY * r}`,
      `Q ${midX} ${y2} ${midX + signX2 * r} ${y2}`,
      `L ${x2} ${y2}`,
    ].join(' '),
    points: [source, { x: midX, y: y1 }, { x: midX, y: y2 }, target],
  }
}

export function pointsToPath(points: readonly OrthogonalPoint[], radius = 8): string {
  if (points.length === 0) {
    return ''
  }
  const first = points[0]
  if (!first) {
    return ''
  }
  if (points.length === 1) {
    return `M ${first.x} ${first.y}`
  }

  const segments: string[] = [`M ${first.x} ${first.y}`]
  for (let index = 1; index < points.length - 1; index += 1) {
    const previous = points[index - 1]
    const current = points[index]
    const next = points[index + 1]
    if (!previous || !current || !next) {
      continue
    }
    const incoming = { x: current.x - previous.x, y: current.y - previous.y }
    const outgoing = { x: next.x - current.x, y: next.y - current.y }
    const incomingLength = Math.hypot(incoming.x, incoming.y)
    const outgoingLength = Math.hypot(outgoing.x, outgoing.y)
    if (incomingLength === 0 || outgoingLength === 0) {
      segments.push(`L ${current.x} ${current.y}`)
      continue
    }
    const isCollinear = Math.abs(incoming.x * outgoing.y - incoming.y * outgoing.x) < 0.001
    if (isCollinear) {
      segments.push(`L ${current.x} ${current.y}`)
      continue
    }
    const corner = Math.min(radius, incomingLength / 2, outgoingLength / 2)
    const before = {
      x: current.x - (incoming.x / incomingLength) * corner,
      y: current.y - (incoming.y / incomingLength) * corner,
    }
    const after = {
      x: current.x + (outgoing.x / outgoingLength) * corner,
      y: current.y + (outgoing.y / outgoingLength) * corner,
    }
    segments.push(`L ${before.x} ${before.y}`)
    segments.push(`Q ${current.x} ${current.y} ${after.x} ${after.y}`)
  }
  const last = points[points.length - 1]
  if (last) {
    segments.push(`L ${last.x} ${last.y}`)
  }
  return segments.join(' ')
}
