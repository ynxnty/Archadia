import { describe, expect, it } from 'vitest'
import { buildArchNodeCardDataMap } from './arch-node-data'

describe('arch node data mapping', () => {
  it('maps AEL components and ownership bindings into node card data', () => {
    const map = buildArchNodeCardDataMap({
      components: [
        {
          id: 'renderer_fsd',
          title: 'Renderer FSD',
          statement: 'Presents the cockpit.',
          description: null,
          parent: null,
          external: false,
          runtime: 'electron_renderer',
          visibility: 'public',
          forbids: ['main_process'],
        },
      ],
      bindings: [
        {
          componentId: 'renderer_fsd',
          owns: ['src/renderer/**'],
          packages: [],
          ownPurposes: {},
        },
      ],
      uses: [],
      invariants: [],
      flows: [],
    })

    expect(map.get('renderer_fsd')).toMatchObject({
      id: 'renderer_fsd',
      label: 'Renderer FSD',
      type: 'RENDERER',
      icon: 'layout',
      pathGlob: 'src/renderer/**',
      tech: 'renderer_fsd',
      footerRight: '1 forbids',
    })
  })
})
