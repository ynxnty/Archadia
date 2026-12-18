import { expect, test } from '@playwright/test'
import { launchArchadia, startGitHubMock } from './fixtures'

test('registers a PAT and shows the authenticated state', async () => {
  const mock = await startGitHubMock()
  const archadia = await launchArchadia({ env: mock.env() })

  try {
    const window = await archadia.application.firstWindow()
    await window.getByRole('button', { name: 'GitHub Authentication settings' }).click()

    await expect(window.getByRole('heading', { name: 'GitHub Authentication' })).toBeVisible()

    const token = 'github_pat_e2e_secret_token_12345'
    await window.getByLabel('Register PAT').fill(token)
    await window.getByRole('button', { name: 'Save PAT' }).click()

    await expect(window.getByRole('heading', { name: 'Authenticated via PAT' })).toBeVisible()
    await expect(window.getByLabel('Register PAT')).toHaveCount(0)
    await expect(window.getByText(token)).toHaveCount(0)
  } finally {
    await archadia.close()
    await mock.close()
  }
})
