import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import type {
  AelSpecSnapshot,
  ImpactedComponentImpact,
  PullRequestImpactEvaluation,
  PullRequestImpactFile,
} from '@shared-contracts/domain'
import picomatch from 'picomatch'

export interface EvaluatePullRequestImpactInput {
  snapshot: AelSpecSnapshot
  ignorePatterns: readonly string[]
  files: readonly PullRequestImpactFile[]
}

interface ComponentMatcher {
  componentId: string
  matches: (path: string) => boolean
}

function normalizePath(value: string): string {
  return value.replaceAll('\\', '/').replace(/^\.\//, '')
}

function normalizeGlob(value: string): string {
  return value.trim().replaceAll('\\', '/').replace(/^\.\//, '')
}

function compilePatterns(patterns: readonly string[]): Array<(path: string) => boolean> {
  const matchers: Array<(path: string) => boolean> = []
  for (const rawPattern of patterns) {
    const pattern = normalizeGlob(rawPattern)
    if (!pattern) {
      continue
    }
    try {
      matchers.push(picomatch(pattern, { dot: true }))
    } catch {
      matchers.push(() => false)
    }
  }
  return matchers
}

export function parseAelIgnorePatterns(content: string): string[] {
  const normalized = content.replace(/\r\n/g, '\n')
  const section = /^\s*\[ael\]\s*$/m.exec(normalized)
  if (!section) {
    return []
  }
  const afterSection = normalized.slice(section.index + section[0].length)
  const nextSection = /^\s*\[[^\]]+\]\s*$/m.exec(afterSection)
  const block = nextSection ? afterSection.slice(0, nextSection.index) : afterSection
  const ignoreMatch = /(?:^|\n)\s*ignore\s*=\s*\[([\s\S]*?)\]/.exec(block)
  if (!ignoreMatch?.[1]) {
    return []
  }
  const patterns: string[] = []
  const stringPattern = /"((?:\\.|[^"\\])*)"|'((?:\\.|[^'\\])*)'/g
  for (const match of ignoreMatch[1].matchAll(stringPattern)) {
    const raw = match[1] ?? match[2] ?? ''
    patterns.push(raw.replace(/\\(["'\\])/g, '$1'))
  }
  return patterns
}

export async function readAelIgnorePatterns(rootPath: string): Promise<string[]> {
  try {
    const content = await readFile(join(rootPath, '.ael', 'kcl.mod'), 'utf8')
    return parseAelIgnorePatterns(content)
  } catch {
    return []
  }
}

function compareFiles(left: PullRequestImpactFile, right: PullRequestImpactFile): number {
  const filename = left.filename.localeCompare(right.filename)
  if (filename !== 0) {
    return filename
  }
  return (left.previousFilename ?? '').localeCompare(right.previousFilename ?? '')
}

export function evaluatePullRequestImpact(
  input: EvaluatePullRequestImpactInput,
): PullRequestImpactEvaluation {
  const ignoreMatchers = compilePatterns(input.ignorePatterns)

  const ownsByComponent = new Map<string, string[]>()
  for (const binding of input.snapshot.bindings) {
    const owns = ownsByComponent.get(binding.componentId) ?? []
    owns.push(...binding.owns)
    ownsByComponent.set(binding.componentId, owns)
  }
  const componentMatchers: ComponentMatcher[] = [...ownsByComponent.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([componentId, owns]) => {
      const matchers = compilePatterns(owns)
      return {
        componentId,
        matches: (path: string) => matchers.some((matcher) => matcher(path)),
      }
    })

  const aggregated = new Map<string, ImpactedComponentImpact>()
  const unmappedFiles: PullRequestImpactFile[] = []

  for (const file of input.files) {
    const paths = [file.filename]
    if (file.previousFilename !== null) {
      paths.push(file.previousFilename)
    }
    const uniquePaths = [...new Set(paths.map(normalizePath))]
    const candidatePaths = uniquePaths.filter(
      (path) => !ignoreMatchers.some((matcher) => matcher(path)),
    )
    if (candidatePaths.length === 0) {
      continue
    }

    const matchedComponents = componentMatchers.filter((matcher) =>
      candidatePaths.some((path) => matcher.matches(path)),
    )
    if (matchedComponents.length === 0) {
      unmappedFiles.push(file)
      continue
    }

    for (const matcher of matchedComponents) {
      const existing = aggregated.get(matcher.componentId) ?? {
        componentId: matcher.componentId,
        fileCount: 0,
        additions: 0,
        deletions: 0,
        files: [],
      }
      existing.fileCount += 1
      existing.additions += file.additions
      existing.deletions += file.deletions
      existing.files.push(file)
      aggregated.set(matcher.componentId, existing)
    }
  }

  const impactedComponents = [...aggregated.values()]
    .sort((left, right) => left.componentId.localeCompare(right.componentId))
    .map((component) => ({
      ...component,
      files: [...component.files].sort(compareFiles),
    }))
  unmappedFiles.sort(compareFiles)

  return { impactedComponents, unmappedFiles }
}
