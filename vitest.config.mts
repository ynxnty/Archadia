import { resolve } from 'node:path'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: {
    alias: {
      '@shared-contracts': resolve(import.meta.dirname, 'src/shared-contracts'),
      '@': resolve(import.meta.dirname, 'src/renderer'),
    },
  },
  test: {
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx', 'scripts/**/*.test.mjs'],
    exclude: ['design/**', 'e2e/**', 'node_modules/**', 'out/**', 'dist/**', 'coverage/**'],
  },
})
