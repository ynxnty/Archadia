import { describe, expect, it } from 'vitest'
import { parseGitHubOrigin } from './origin'

describe('parseGitHubOrigin', () => {
  it.each([
    ['https://github.com/acme/archadia.git', { owner: 'acme', name: 'archadia' }],
    ['https://github.com/acme/archadia', { owner: 'acme', name: 'archadia' }],
    ['https://github.com/acme/archadia/', { owner: 'acme', name: 'archadia' }],
    [
      'https://user:token@github.com/acme/payment-core.git',
      { owner: 'acme', name: 'payment-core' },
    ],
    ['git@github.com:acme/archadia.git', { owner: 'acme', name: 'archadia' }],
    ['git@github.com:acme/archadia', { owner: 'acme', name: 'archadia' }],
    ['ssh://git@github.com/acme/archadia.git', { owner: 'acme', name: 'archadia' }],
    ['git://github.com/acme/archadia.git', { owner: 'acme', name: 'archadia' }],
    ['https://GitHub.com/Acme/My.Repo_2.git', { owner: 'Acme', name: 'My.Repo_2' }],
  ])('extracts owner and name from %s', (originUrl, expected) => {
    expect(parseGitHubOrigin(originUrl)).toEqual(expected)
  })

  it.each([
    null,
    undefined,
    '',
    '   ',
    'https://gitlab.com/acme/archadia.git',
    'git@gitlab.com:acme/archadia.git',
    'ssh://git@github.example.com/acme/archadia.git',
    '/Users/acme/dev/archadia',
    'https://github.com/acme',
    'https://github.com/acme/archadia/tree/main',
    'https://github.com/acme/archadia.git/extra',
    'file:///Users/acme/dev/archadia',
    'not a url',
  ])('returns null for non-GitHub or malformed origin %s', (originUrl) => {
    expect(parseGitHubOrigin(originUrl)).toBeNull()
  })
})
