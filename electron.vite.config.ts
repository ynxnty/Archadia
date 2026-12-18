import { resolve } from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'electron-vite'

const sharedContracts = resolve(__dirname, 'src/shared-contracts')
const renderer = resolve(__dirname, 'src/renderer')

export default defineConfig({
  main: {
    resolve: {
      alias: {
        '@shared-contracts': sharedContracts,
      },
    },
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
