import type { AelSpecSnapshot, PullRequestImpactFile } from '@shared-contracts/domain'
import { describe, expect, it } from 'vitest'
import { evaluatePullRequestImpact, parseAelIgnorePatterns, readAelIgnorePatterns } from './impact'

function snapshot(bindings: Record<string, string[]>): AelSpecSnapshot {
  return {
    components: [],
    bindings: Object.entries(bindings).map(([componentId, owns]) => ({
      componentId,
      owns,
      packages: [],
      ownPurposes: {},
    })),
    uses: [],
    invariants: [],
    flows: [],
  }
}

function file(
  filename: string,
  overrides: Partial<PullRequestImpactFile> = {},
): PullRequestImpactFile {
  return {
    filename,
    previousFilename: null,
    status: 'modified',
    additions: 1,
    deletions: 0,
    ...overrides,
  }
}

describe('pull request impact evaluation', () => {
  it('counts a file in every matching component without giving priority to one glob', () => {
    const result = evaluatePullRequestImpact({
      snapshot: snapshot({
        comp_shared: ['src/shared/**'],
        comp_utils: ['src/shared/utils/**'],
        comp_other: ['src/other/**'],
      }),
      ignorePatterns: [],
      files: [
        file('src/shared/utils/format.ts', { additions: 10, deletions: 3 }),
        file('src/other/a.ts', { additions: 2, deletions: 1 }),
      ],
    })

    expect(result.impactedComponents).toEqual([
      {
        componentId: 'comp_other',
        fileCount: 1,
        additions: 2,
        deletions: 1,
        files: [expect.objectContaining({ filename: 'src/other/a.ts' })],
      },
      {
        componentId: 'comp_shared',
        fileCount: 1,
        additions: 10,
        deletions: 3,
        files: [expect.objectContaining({ filename: 'src/shared/utils/format.ts' })],
      },
      {
        componentId: 'comp_utils',
        fileCount: 1,
        additions: 10,
        deletions: 3,
        files: [expect.objectContaining({ filename: 'src/shared/utils/format.ts' })],
      },
    ])
    expect(result.unmappedFiles).toEqual([])
  })

  it('matches renamed files against both previous and current paths', () => {
    const result = evaluatePullRequestImpact({
      snapshot: snapshot({
        comp_a: ['src/a/**'],
        comp_b: ['src/b/**'],
      }),
      ignorePatterns: [],
      files: [
        file('src/b/new.ts', {
          previousFilename: 'src/a/old.ts',
          status: 'renamed',
          additions: 4,
          deletions: 2,
        }),
        file('docs/moved.md', {
          previousFilename: 'src/a/removed.ts',
          status: 'renamed',
          additions: 1,
          deletions: 5,
        }),
      ],
    })

    expect(result.impactedComponents).toEqual([
      expect.objectContaining({
        componentId: 'comp_a',
        fileCount: 2,
        additions: 5,
        deletions: 7,
      }),
      expect.objectContaining({
        componentId: 'comp_b',
        fileCount: 1,
        additions: 4,
        deletions: 2,
      }),
    ])
    expect(result.unmappedFiles).toEqual([])
  })

  it('excludes ignored paths and reports unmatched files as unmapped', () => {
    const result = evaluatePullRequestImpact({
      snapshot: snapshot({ comp_a: ['src/a/**'] }),
      ignorePatterns: ['design/**', 'README.md'],
      files: [
        file('design/notes.md'),
        file('README.md'),
        file('src/a/main.ts', { additions: 3, deletions: 1 }),
        file('docs/runbook.md', { additions: 8, deletions: 2 }),
        file('src/a/from-design.ts', {
          previousFilename: 'design/old.md',
          status: 'renamed',
        }),
      ],
    })

    expect(result.impactedComponents).toEqual([
      expect.objectContaining({
        componentId: 'comp_a',
        fileCount: 2,
        additions: 4,
        deletions: 1,
      }),
    ])
    expect(result.unmappedFiles.map((entry) => entry.filename)).toEqual(['docs/runbook.md'])
  })

  it('parses [ael] ignore patterns from kcl.mod and tolerates missing files', async () => {
    const content = `[package]
name = "archadia"

[ael]
# Repository-relative globs
ignore = [
  "design/**",
  'e2e/**',
  "electron.vite.config.ts",
]

[other]
ignore = ["ignored/**"]
`
    expect(parseAelIgnorePatterns(content)).toEqual([
      'design/**',
      'e2e/**',
      'electron.vite.config.ts',
    ])
    expect(parseAelIgnorePatterns('[package]\nname = "x"\n')).toEqual([])
    const missing = joinMissingRoot()
    await expect(readAelIgnorePatterns(missing)).resolves.toEqual([])
  })

  it('evaluates 1,000 files efficiently', () => {
    const bindings: Record<string, string[]> = {}
    for (let index = 0; index < 20; index += 1) {
      bindings[`component_${String(index).padStart(2, '0')}`] = [`packages/module-${index}/src/**`]
    }
    const files: PullRequestImpactFile[] = []
    for (let index = 0; index < 1000; index += 1) {
      const moduleIndex = index % 20
      files.push(
        file(`packages/module-${moduleIndex}/src/file-${index}.ts`, {
          additions: 2,
          deletions: 1,
        }),
      )
    }
    for (let index = 0; index < 100; index += 1) {
      files.push(file(`docs/unmapped-${index}.md`))
    }

    const startedAt = performance.now()
    const result = evaluatePullRequestImpact({
      snapshot: snapshot(bindings),
      ignorePatterns: ['design/**'],
      files,
    })
    const durationMs = performance.now() - startedAt

    expect(result.impactedComponents).toHaveLength(20)
    expect(result.impactedComponents.reduce((sum, entry) => sum + entry.fileCount, 0)).toBe(1000)
    expect(result.unmappedFiles).toHaveLength(100)
    expect(durationMs).toBeLessThan(2000)
  })
})

function joinMissingRoot(): string {
  return `${process.cwd()}/does-not-exist-${Date.now()}`
}
