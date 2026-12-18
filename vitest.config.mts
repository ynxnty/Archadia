import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
    exclude: ['design/**', 'e2e/**', 'node_modules/**', 'out/**', 'dist/**', 'coverage/**'],
  },
})
