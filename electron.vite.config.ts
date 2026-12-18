import { cpSync, rmSync } from 'node:fs'
import { resolve } from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'electron-vite'
import type { Plugin } from 'vite'

const sharedContracts = resolve(__dirname, 'src/shared-contracts')
const renderer = resolve(__dirname, 'src/renderer')

function bundleDatabaseMigrations(): Plugin {
  const copyMigrations = () => {
    const source = resolve(__dirname, 'src/main/db/migrations')
    const target = resolve(__dirname, 'out/main/migrations')
    rmSync(target, { recursive: true, force: true })
    cpSync(source, target, { recursive: true })
  }

  return {
    name: 'bundle-database-migrations',
    buildStart: copyMigrations,
    closeBundle: copyMigrations,
  }
}

export default defineConfig({
  main: {
    resolve: {
      alias: {
        '@shared-contracts': sharedContracts,
      },
    },
    plugins: [bundleDatabaseMigrations()],
    build: {
      rolldownOptions: {
        input: {
          index: resolve(__dirname, 'src/main/app/index.ts'),
          worker: resolve(__dirname, 'src/worker/runtime/index.ts'),
        },
      },
    },
  },
  preload: {
    resolve: {
      alias: {
        '@shared-contracts': sharedContracts,
      },
    },
    build: {
      rolldownOptions: {
        input: {
          index: resolve(__dirname, 'src/preload/index.ts'),
        },
      },
    },
  },
  renderer: {
    root: renderer,
    resolve: {
      alias: {
        '@shared-contracts': sharedContracts,
        '@': renderer,
      },
    },
    plugins: [react(), tailwindcss()],
    build: {
      rolldownOptions: {
        input: resolve(renderer, 'index.html'),
      },
    },
  },
})
