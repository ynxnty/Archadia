import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from '@playwright/test'
import {
  createGitFixture,
  defaultGitHubFixture,
  type GitHubMockIssue,
  startGitHubMock,
} from './fixtures'

test('creates a clean git repository fixture with the Archadia AEL Spec', () => {
  const fixture = createGitFixture()

  try {
    expect(existsSync(join(fixture.path, '.ael/system.k'))).toBe(true)
    expect(existsSync(join(fixture.path, 'docs/adr/0001-record-architecture-decisions.md'))).toBe(
      true,
    )
    expect(fixture.git(['remote', 'get-url', 'origin']).trim()).toBe(
      'https://github.com/archadia-fixture/archadia-fixture.git',
    )
    expect(fixture.git(['rev-parse', '--abbrev-ref', 'HEAD']).trim()).toBe('main')
    expect(fixture.snapshot()).toEqual({
      head: fixture.git(['rev-parse', 'HEAD']).trim(),
      status: '',
      diff: '',
      staged: '',
    })

    fixture.writeFile('README.md', '# Updated fixture\n')
    expect(fixture.snapshot().status).toBe(' M README.md\n')
    const head = fixture.commit('Update fixture README')
    expect(fixture.snapshot()).toMatchObject({ head, status: '', diff: '', staged: '' })
  } finally {
    fixture.dispose()
  }
})

test('mocks GitHub REST, ETag, and GraphQL responses', async () => {
  const mock = await startGitHubMock()

  try {
    const issuesUrl = `${mock.url}/repos/acme/archadia/issues`
    const issuesResponse = await fetch(issuesUrl)
    expect(issuesResponse.status).toBe(200)
    const issues = (await issuesResponse.json()) as GitHubMockIssue[]
    expect(issues.map((issue) => issue.number)).toEqual([1])

    const etag = issuesResponse.headers.get('etag')
    expect(etag).toBeTruthy()
    if (!etag) {
      throw new Error('Expected the mock GitHub API to return an ETag')
    }

    const notModifiedResponse = await fetch(issuesUrl, {
      headers: { 'If-None-Match': etag },
    })
    expect(notModifiedResponse.status).toBe(304)

    const filesResponse = await fetch(`${mock.url}/repos/acme/archadia/pulls/2/files`)
    expect(filesResponse.status).toBe(200)
    expect(await filesResponse.json()).toEqual(defaultGitHubFixture.pullFiles[2])

    const graphqlResponse = await fetch(`${mock.url}/graphql`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query:
          'query($number: Int!) { repository { pullRequest(number: $number) { closingIssuesReferences { nodes { number } } } } }',
        variables: { number: 2 },
      }),
    })
    expect(graphqlResponse.status).toBe(200)
    expect(await graphqlResponse.json()).toEqual({
      data: {
        repository: {
          pullRequest: {
            closingIssuesReferences: {
              nodes: [{ number: 1 }],
            },
          },
        },
      },
    })

    const missingResponse = await fetch(`${mock.url}/not-mocked`)
    expect(missingResponse.status).toBe(404)
    expect(mock.requests).toHaveLength(5)
    expect(mock.env()).toEqual({ ARCHADIA_GITHUB_API_URL: mock.url })
  } finally {
    await mock.close()
  }
})
