/// <reference types="vitest" />
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import { apiDevPlugin } from './vite-plugins/api-dev.js'

const rootDir = dirname(fileURLToPath(import.meta.url))

// https://vite.dev/config/
// Note: Vite 8 (rolldown) and Vitest 3 (rollup) have a type-level Plugin
// mismatch. The runtime is fine; we type as `any[]` to keep both happy.
export default defineConfig({
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  plugins: [react(), apiDevPlugin()] as any,
  build: {
    rollupOptions: {
      input: {
        main: resolve(rootDir, 'index.html'),
        playground: resolve(rootDir, 'playground/index.html'),
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/**/*.test.{ts,tsx}', 'src/test/**', 'src/main.tsx'],
    },
  },
})
