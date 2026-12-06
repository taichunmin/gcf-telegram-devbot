import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    env: { LOG_LEVEL: 'silent' }, // pino writes to stdout directly, not through console
    root: './src',
  },
})
