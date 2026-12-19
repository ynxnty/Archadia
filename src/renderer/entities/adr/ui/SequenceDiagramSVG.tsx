import type { AdrSequenceActor, AdrSequenceStep } from '@shared-contracts/domain'
import { useEffect, useId, useMemo, useState } from 'react'
import { useUIEnv } from '@/shared/config'

const ASCII_CHAR_WIDTH = 6.4
const WIDE_CHAR_WIDTH = 11
const MIN_LABEL_WIDTH = 124
const MAX_LABEL_WIDTH = 310

function isWideCodePoint(codePoint: number): boolean {
  return (
    (codePoint >= 0x1100 && codePoint <= 0x115f) ||
    (codePoint >= 0x2e80 && codePoint <= 0xa4cf && codePoint !== 0x303f) ||
    (codePoint >= 0xac00 && codePoint <= 0xd7a3) ||
    (codePoint >= 0xf900 && codePoint <= 0xfaff) ||
    (codePoint >= 0xfe30 && codePoint <= 0xfe4f) ||
    (codePoint >= 0xff00 && codePoint <= 0xff60) ||
    (codePoint >= 0xffe0 && codePoint <= 0xffe6) ||
    (codePoint >= 0x1f300 && codePoint <= 0x1faff) ||
    (codePoint >= 0x20000 && codePoint <= 0x3fffd)
  )
}

function isCombiningMark(codePoint: number): boolean {
  return (
    (codePoint >= 0x0300 && codePoint <= 0x036f) || (codePoint >= 0x200b && codePoint <= 0x200f)
  )
}

export function visualWidth(text: string): number {
  let width = 0
  for (const character of text) {
    const codePoint = character.codePointAt(0) ?? 0
    if (isCombiningMark(codePoint)) {
      continue
    }
    width += isWideCodePoint(codePoint) ? WIDE_CHAR_WIDTH : ASCII_CHAR_WIDTH
  }
  return width
}

export function sequenceLabelWidth(text: string): number {
  return Math.min(MAX_LABEL_WIDTH, Math.max(MIN_LABEL_WIDTH, visualWidth(text) + 24))
}

export interface SequenceDiagramSVGProps {
  actors: readonly AdrSequenceActor[]
  steps: readonly AdrSequenceStep[]
}

export function SequenceDiagramSVG({ actors, steps }: SequenceDiagramSVGProps) {
  const { isDark, motionEnabled } = useUIEnv()
  const [activeStepIndex, setActiveStepIndex] = useState(0)
  const filterId = `seq-packet-glow-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`

  useEffect(() => {
    setActiveStepIndex(0)
    if (!motionEnabled || steps.length <= 1) {
      return
    }
    const timer = setInterval(() => {
      setActiveStepIndex((previous) => (previous + 1) % steps.length)
    }, 1500)
    return () => clearInterval(timer)
  }, [steps, motionEnabled])

  const keyedSteps = useMemo(() => {
    const seen = new Map<string, number>()
    return steps.map((step, index) => {
      const base = `${step.from}->${step.to}:${step.label}`
      const occurrence = (seen.get(base) ?? 0) + 1
      seen.set(base, occurrence)
      return { step, index, key: `${base}#${occurrence}` }
    })
  }, [steps])
  const actorIndexById = new Map(actors.map((actor, index) => [actor.id, index]))
  const activeStep = steps[activeStepIndex] ?? steps[0]
  const arrowColor = isDark ? '#BBE9F4' : '#2B8B84'
  const dimArrowColor = isDark ? '#32526B' : '#94A3B8'
  const lifelineColor = isDark ? '#2B4670' : '#CBD5E1'
  const boxFill = isDark ? '#0A0F16' : '#FFFFFF'
  const boxStroke = isDark ? '#2B8B84' : '#CBD5E1'
  const activeBoxStroke = isDark ? '#BBE9F4' : '#243D78'
  const actorTextColor = isDark ? '#F0F9FC' : '#0F172A'
  const labelTextColor = isDark ? '#E2F3F8' : '#1E293B'
  const labelBgFill = isDark ? '#030508' : '#F8FAFC'
  const labelBgStroke = isDark ? '#243D78' : '#E2E8F0'
  const rowGap = 48
  const svgWidth = Math.max(600, actors.length * 200)
  const svgHeight = Math.max(220, 92 + steps.length * rowGap)
  const actorCenter = (index: number) => 100 + index * 200

  return (
    <svg
      data-testid="sequence-diagram-svg"
      role="img"
      aria-label="Sequence diagram"
      viewBox={`0 0 ${svgWidth} ${svgHeight}`}
      className="w-full h-auto block overflow-visible"
    >
      <title>Sequence diagram</title>
      <defs>
        <filter id={filterId} x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation={isDark ? '2.8' : '1.6'} result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {actors.map((actor, index) => {
        const centerX = actorCenter(index)
        const isActorActive =
          motionEnabled &&
          activeStep !== undefined &&
          (activeStep.from === actor.id || activeStep.to === actor.id)
        return (
          <g key={actor.id}>
            <line
              x1={centerX}
              y1={38}
              x2={centerX}
              y2={svgHeight - 14}
              stroke={isActorActive ? arrowColor : lifelineColor}
              strokeOpacity={isActorActive ? 0.55 : 0.9}
              strokeWidth="1.5"
              strokeDasharray="4 4"
              style={{ transition: 'stroke 0.25s ease, stroke-opacity 0.25s ease' }}
            />
            <rect
              x={centerX - 72}
              y={8}
              width={144}
              height={30}
              rx={8}
              fill={boxFill}
              stroke={isActorActive ? activeBoxStroke : boxStroke}
              strokeWidth={isActorActive ? '1.75' : '1.25'}
              style={{ transition: 'stroke 0.25s ease, stroke-width 0.25s ease' }}
            />
            <text
              x={centerX}
              y={27}
              textAnchor="middle"
              fill={actorTextColor}
              className="text-[10.5px] font-semibold"
            >
              {actor.label}
            </text>
          </g>
        )
      })}

      {keyedSteps.map(({ step, index, key: stepKey }) => {
        const fromIndex = actorIndexById.get(step.from) ?? 0
        const toIndex = actorIndexById.get(step.to) ?? 0
        const y = 84 + index * rowGap
        const x1 = actorCenter(fromIndex)
        const x2 = actorCenter(toIndex)
        const isSelf = fromIndex === toIndex
        const goingRight = x2 > x1
        const isActive = !motionEnabled || index === activeStepIndex
        const stroke = isActive ? arrowColor : dimArrowColor
        const labelWidth = sequenceLabelWidth(step.label)
        const labelCenterX = isSelf ? x1 + 48 + labelWidth / 2 : (x1 + x2) / 2
        const motionPath = isSelf
          ? `M ${x1} ${y} L ${x1 + 38} ${y} L ${x1 + 38} ${y + 16} L ${x1 + 4} ${y + 16}`
          : `M ${x1} ${y} L ${goingRight ? x2 - 4 : x2 + 4} ${y}`

        return (
          <g
            key={stepKey}
            style={{ opacity: isActive ? 1 : 0.52, transition: 'opacity 0.28s ease' }}
          >
            {isSelf ? (
              <>
                <path
                  d={`M ${x1} ${y} L ${x1 + 38} ${y} L ${x1 + 38} ${y + 16} L ${x1 + 9} ${y + 16}`}
                  fill="none"
                  stroke={stroke}
                  strokeWidth={isActive ? '2.2' : '1.75'}
                  strokeLinejoin="round"
                  strokeDasharray={motionEnabled && isActive ? '5 4' : undefined}
                  className={motionEnabled && isActive ? 'animate-flow-dash' : ''}
                />
                <polygon
                  points={`${x1 + 1},${y + 16} ${x1 + 10},${y + 11.5} ${x1 + 10},${y + 20.5}`}
                  fill={stroke}
                />
              </>
            ) : (
              <>
                <circle cx={x1} cy={y} r="3" fill={stroke} />
                <line
                  x1={x1}
                  y1={y}
                  x2={goingRight ? x2 - 9 : x2 + 9}
                  y2={y}
                  stroke={stroke}
                  strokeWidth={isActive ? '2.2' : '1.75'}
                  strokeDasharray={motionEnabled && isActive ? '5 4' : undefined}
                  className={motionEnabled && isActive ? 'animate-flow-dash' : ''}
                />
                <polygon
                  points={
                    goingRight
                      ? `${x2 - 1},${y} ${x2 - 10},${y - 4.5} ${x2 - 10},${y + 4.5}`
                      : `${x2 + 1},${y} ${x2 + 10},${y - 4.5} ${x2 + 10},${y + 4.5}`
                  }
                  fill={stroke}
                />
              </>
            )}

            {motionEnabled && isActive && (
              <circle
                key={`pkt-${stepKey}-${activeStepIndex}`}
                r="3.8"
                fill={isDark ? '#E8FBFF' : '#243D78'}
                filter={`url(#${filterId})`}
              >
                <animateMotion dur="1.15s" repeatCount="indefinite" path={motionPath} />
              </circle>
            )}

            <rect
              x={labelCenterX - labelWidth / 2}
              y={y - 25}
              width={labelWidth}
              height={19}
              rx={5}
              fill={labelBgFill}
              stroke={isActive ? arrowColor : labelBgStroke}
              strokeWidth={isActive ? '1.2' : '1'}
            />
            <text
              x={labelCenterX}
              y={y - 12.5}
              textAnchor="middle"
              fill={labelTextColor}
              className="text-[9.5px] font-medium"
            >
              {step.label}
            </text>
          </g>
        )
      })}
    </svg>
  )
}
