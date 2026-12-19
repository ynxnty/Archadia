import { describe, expect, it, vi } from 'vitest'
import { CLOSING_ISSUES_REFERENCES_QUERY, createGithubRestClient } from './rest-client'

describe('GitHub GraphQL closing references client', () => {
  it('posts the closingIssuesReferences query and deduplicates issue numbers', async () => {
    const fetchMock = vi.fn<typeof fetch>(async (input, init) => {
      expect(String(input)).toBe('https://api.github.com/graphql')
      expect(init?.method).toBe('POST')
      expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer secret')
      const body = JSON.parse(String(init?.body)) as {
        query: string
        variables: Record<string, unknown>
      }
      expect(body.query).toBe(CLOSING_ISSUES_REFERENCES_QUERY)
      expect(body.variables).toEqual({ owner: 'acme', repo: 'archadia', number: 7 })
      return new Response(
        JSON.stringify({
          data: {
            repository: {
              pullRequest: {
                closingIssuesReferences: {
                  nodes: [{ number: 3 }, { number: 1 }, { number: 3 }],
                },
              },
            },
          },
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      )
    })
    const client = createGithubRestClient({
      fetch: fetchMock,
      getAccessToken: async () => 'secret',
    })

    await expect(
      client.fetchClosingIssuesReferences({ owner: 'acme', repo: 'archadia', pullNumber: 7 }),
    ).resolves.toEqual({ kind: 'ok', data: [1, 3], etag: null })
  })

  it('maps GraphQL errors and offline failures', async () => {
    const graphqlErrorsClient = createGithubRestClient({
      fetch: vi.fn<typeof fetch>(
        async () =>
          new Response(JSON.stringify({ errors: [{ message: 'denied' }] }), {
            status: 200,
            headers: { 'content-type': 'application/json' },
          }),
      ),
    })
    await expect(
      graphqlErrorsClient.fetchClosingIssuesReferences({
        owner: 'acme',
        repo: 'archadia',
        pullNumber: 7,
      }),
    ).resolves.toMatchObject({ kind: 'error', message: 'GitHub GraphQL returned errors' })

    const offlineClient = createGithubRestClient({
      fetch: vi.fn<typeof fetch>(async () => {
        throw new Error('offline')
      }),
    })
    await expect(
      offlineClient.fetchClosingIssuesReferences({
        owner: 'acme',
        repo: 'archadia',
        pullNumber: 7,
      }),
    ).resolves.toEqual({ kind: 'offline' })
  })
})
