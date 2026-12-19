// @vitest-environment jsdom
import type { PullRequestImpactFile } from '@shared-contracts/domain'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { UIEnvProvider } from '@/shared/config'
import { ChangedFileRow } from './ChangedFileRow'
import { ImpactedComponentsList } from './ImpactedComponentsList'
import { UnmappedFilesGroup } from './UnmappedFilesGroup'

const unmappedFile: PullRequestImpactFile = {
  filename: 'README.md',
  previousFilename: null,
  status: 'modified',
  additions: 2,
  deletions: 1,
}

function renderWithEnv(node: React.ReactNode) {
  return render(
    <UIEnvProvider initialSettings={{ theme: 'dark', motionEnabled: true }}>{node}</UIEnvProvider>,
  )
}

afterEach(() => {
  cleanup()
})

describe('PR impact presentation', () => {
  it('renders the target node slot on a changed file row', () => {
    renderWithEnv(
      <ChangedFileRow
        path="src/renderer/app/index.tsx"
        adds="+15"
        dels="-3"
        targetNodeSlot={<span>Renderer FSD</span>}
        testId="changed-row"
      />,
    )

    const row = screen.getByTestId('changed-row')
    expect(row.textContent).toContain('src/renderer/app/index.tsx')
    expect(row.textContent).toContain('+15')
    expect(row.textContent).toContain('-3')
    expect(row.textContent).toContain('Renderer FSD')
  })

  it('groups unmapped files with the Unmapped badge', () => {
    renderWithEnv(<UnmappedFilesGroup files={[unmappedFile]} />)

    expect(screen.getByTestId('pr-unmapped-group').textContent).toContain('Unmapped (1)')
    const row = screen.getByTestId('pr-unmapped-file-README.md')
    expect(row.textContent).toContain('README.md')
    expect(row.textContent).toContain('+2')
    expect(row.textContent).toContain('-1')
    expect(row.textContent).toContain('Unmapped')
  })

  it('lists impacted components with diff counts', () => {
    renderWithEnv(
      <ImpactedComponentsList
        components={[
          {
            componentId: 'renderer_fsd',
            label: 'Renderer FSD',
            fileCount: 2,
            additions: 12,
            deletions: 4,
          },
        ]}
      />,
    )

    const row = screen.getByTestId('pr-impacted-component-renderer_fsd')
    expect(row.textContent).toContain('Renderer FSD')
    expect(row.textContent).toContain('renderer_fsd')
    expect(row.textContent).toContain('2 files')
    expect(row.textContent).toContain('+12')
    expect(row.textContent).toContain('-4')
  })
})
