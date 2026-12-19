import { execFileSync } from 'node:child_process'
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, relative, resolve, sep } from 'node:path'

const archadiaRoot = resolve(__dirname, '..', '..')
const defaultOriginUrl = 'https://github.com/archadia-fixture/archadia-fixture.git'
const defaultBranch = 'main'

const defaultFiles: Record<string, string> = {
  'README.md': '# Archadia E2E fixture\n',
  'docs/adr/0001-record-architecture-decisions.md': [
    '---',
    'status: accepted',
    'date: 2026-12-18',
    '---',
    '',
    '# Record architecture decisions',
    '',
    '## Context',
    '',
    'This fixture repository is used by Archadia E2E tests.',
    '',
    '## Decision',
    '',
    'Keep the fixture deterministic and readable.',
    '',
  ].join('\n'),
}

export interface CreateGitFixtureOptions {
  files?: Record<string, string>
  copyAel?: boolean
  omitFlows?: boolean
  originUrl?: string | null
  branch?: string
}

export interface GitFixtureSnapshot {
  head: string
  status: string
  diff: string
  staged: string
}

export interface GitFixture {
  readonly path: string
  readonly branch: string
  git: (args: string[]) => string
  writeFile: (relativePath: string, contents: string) => void
  commit: (message: string) => string
  snapshot: () => GitFixtureSnapshot
  dispose: () => void
}

export function createGitFixture(options: CreateGitFixtureOptions = {}): GitFixture {
  const fixturePath = realpathSync.native(mkdtempSync(join(tmpdir(), 'archadia-git-fixture-')))
  const branch = options.branch ?? defaultBranch

  const git = (args: string[]): string =>
    execFileSync('git', args, {
      cwd: fixturePath,
      encoding: 'utf8',
      env: {
        ...process.env,
        GIT_TERMINAL_PROMPT: '0',
        LC_ALL: 'C',
      },
    }).replace(/\r\n/g, '\n')

  try {
    git(['init', '-b', branch])
    git(['config', 'user.name', 'Archadia E2E'])
    git(['config', 'user.email', 'archadia-e2e@example.com'])
    git(['config', 'commit.gpgsign', 'false'])
    git(['config', 'core.autocrlf', 'false'])

    if (options.copyAel !== false) {
      const sourceAel = join(archadiaRoot, '.ael')
      cpSync(sourceAel, join(fixturePath, '.ael'), {
        recursive: true,
        filter: (source) => !relative(sourceAel, source).split(sep).includes('.gen'),
      })
      if (options.omitFlows) {
        const flowsPath = join(fixturePath, '.ael', 'flows.k')
        const content = readFileSync(flowsPath, 'utf8')
        const flowsMarker = content.indexOf('# Flows')
        if (flowsMarker === -1) {
          throw new Error('Could not find the Flows section in the AEL fixture')
        }
        const sectionStart = content.lastIndexOf('# ---', flowsMarker)
        writeFileSync(
          flowsPath,
          `${content.slice(0, sectionStart === -1 ? flowsMarker : sectionStart).trimEnd()}\n`,
          'utf8',
        )
      }
    }

    for (const [relativePath, contents] of Object.entries({
      ...defaultFiles,
      ...(options.files ?? {}),
    })) {
      const target = join(fixturePath, relativePath)
      mkdirSync(dirname(target), { recursive: true })
      writeFileSync(target, contents, 'utf8')
    }

    const originUrl = options.originUrl === undefined ? defaultOriginUrl : options.originUrl
    if (originUrl) {
      git(['remote', 'add', 'origin', originUrl])
    }

    git(['add', '--all'])
    git(['commit', '-m', 'Initial fixture commit'])

    return {
      path: fixturePath,
      branch,
      git,
      writeFile: (relativePath, contents) => {
        const target = join(fixturePath, relativePath)
        mkdirSync(dirname(target), { recursive: true })
        writeFileSync(target, contents, 'utf8')
      },
      commit: (message) => {
        git(['add', '--all'])
        git(['commit', '-m', message])
        return git(['rev-parse', 'HEAD']).trim()
      },
      snapshot: () => ({
        head: git(['rev-parse', 'HEAD']).trim(),
        status: git(['status', '--porcelain=v1', '--untracked-files=all']),
        diff: git(['diff', '--binary']),
        staged: git(['diff', '--cached', '--binary']),
      }),
      dispose: () => {
        rmSync(fixturePath, { recursive: true, force: true })
      },
    }
  } catch (error) {
    rmSync(fixturePath, { recursive: true, force: true })
    throw error
  }
}
