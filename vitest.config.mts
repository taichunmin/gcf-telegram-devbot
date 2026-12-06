import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    alias: {
      // tsconfig.json paths: `gcf-telegram-devbot/*` -> src/
      'gcf-telegram-devbot/': fileURLToPath(new URL('./src/', import.meta.url)),
    },
    env: { LOG_LEVEL: 'silent' }, // pino writes to stdout directly, not through console
    root: './src',
  },
})
