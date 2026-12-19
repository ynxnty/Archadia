import type { AelComponent, AelImplBinding, AelSpecSnapshot } from '@shared-contracts/domain'
import type { ArchIconType } from '@/shared/ui'
import type { ArchNodeCardData } from '../ui/ArchNodeCard'

interface StylePreset {
  icon: ArchIconType
  iconGradient: string
}

const STYLE_PRESETS: ReadonlyArray<{ pattern: RegExp; style: StylePreset }> = [
  {
    pattern: /renderer|ui|frontend/i,
    style: { icon: 'layout', iconGradient: 'from-[#2B8B84] to-[#243D78]' },
  },
  {
    pattern: /bridge|rpc|ipc/i,
    style: { icon: 'cable', iconGradient: 'from-[#3AA7A0] to-[#243D78]' },
  },
  {
    pattern: /main|electron/i,
    style: { icon: 'server', iconGradient: 'from-[#243D78] to-[#162752]' },
  },
  {
    pattern: /keychain|auth|security|vault/i,
    style: { icon: 'shield', iconGradient: 'from-[#243D78] via-[#2B8B84] to-[#1D6362]' },
  },
  {
    pattern: /worker|utility|process|runner/i,
    style: { icon: 'cpu', iconGradient: 'from-[#2B8B84] to-[#1D6362]' },
  },
  {
    pattern: /sqlite|db|database|drizzle/i,
    style: { icon: 'database', iconGradient: 'from-[#2D509A] to-[#243D78]' },
  },
  {
    pattern: /github|sync|watch/i,
    style: { icon: 'radio', iconGradient: 'from-[#3CA69E] to-[#2B8B84]' },
  },
  {
    pattern: /parser|adr|ael/i,
    style: { icon: 'parser', iconGradient: 'from-[#2B8B84] via-[#28647E] to-[#243D78]' },
  },
]

function styleForComponent(componentId: string): StylePreset {
  return (
    STYLE_PRESETS.find((preset) => preset.pattern.test(componentId))?.style ?? {
      icon: 'parser',
      iconGradient: 'from-[#2B8B84] to-[#243D78]',
    }
  )
}

function formatType(component: AelComponent): string {
  if (component.runtime) {
    return component.runtime
      .replace(/^electron_/, '')
      .replace(/_/g, ' ')
      .toUpperCase()
  }
  return component.external ? 'EXTERNAL' : 'COMPONENT'
}

export function buildArchNodeCardData(
  component: AelComponent,
  binding: AelImplBinding | undefined,
): ArchNodeCardData {
  const preset = styleForComponent(component.id)
  const owns = binding?.owns.join(' ') || (component.external ? 'external' : 'no owned paths')
  return {
    id: component.id,
    label: component.title || component.id,
    type: formatType(component),
    icon: preset.icon,
    iconGradient: preset.iconGradient,
    tech: component.id,
    pathGlob: owns,
    footerLeft: component.description ?? component.statement ?? '',
    footerRight: `${component.forbids.length} forbids`,
  }
}

export function buildArchNodeCardDataMap(snapshot: AelSpecSnapshot): Map<string, ArchNodeCardData> {
  const bindings = new Map(snapshot.bindings.map((binding) => [binding.componentId, binding]))
  return new Map(
    snapshot.components.map((component) => [
      component.id,
      buildArchNodeCardData(component, bindings.get(component.id)),
    ]),
  )
}
