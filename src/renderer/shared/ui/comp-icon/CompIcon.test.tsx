// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { type ArchIconType, CompIcon } from './CompIcon'

const ICON_CLASSES: Array<[ArchIconType, string]> = [
  ['layout', 'lucide-layout'],
  ['cable', 'lucide-cable'],
  ['server', 'lucide-server'],
  ['shield', 'lucide-shield-check'],
  ['cpu', 'lucide-cpu'],
  ['database', 'lucide-database'],
  ['radio', 'lucide-radio'],
  ['parser', 'lucide-file-search'],
]

afterEach(() => {
  cleanup()
})

describe('CompIcon', () => {
  it.each(ICON_CLASSES)('renders the %s icon', (type, iconClass) => {
    const { container } = render(<CompIcon type={type} />)
    const svg = container.querySelector('svg')
    expect(svg).not.toBeNull()
    expect(svg?.getAttribute('class')).toContain(iconClass)
  })

  it('falls back to the layers icon for unknown types', () => {
    const { container } = render(<CompIcon type="unknown" />)
    const svg = container.querySelector('svg')
    expect(svg?.getAttribute('class')).toContain('lucide-layers')
  })

  it('applies a custom className', () => {
    const { container } = render(<CompIcon type="shield" className="w-6 h-6 text-cyan-400" />)
    const svg = container.querySelector('svg')
    expect(svg?.getAttribute('class')).toContain('w-6 h-6 text-cyan-400')
  })
})
