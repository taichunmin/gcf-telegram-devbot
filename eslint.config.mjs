import { defineConfig } from 'eslint/config'
import neostandard from 'neostandard'

export default defineConfig([
  {
    name: 'gcf-telegram-devbot/projectService',
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  ...neostandard({
    env: ['es2026', 'node', 'vitest'],
    filesTs: ['**/*.ts', '**/*.mts'],
    noJsx: true,
    ts: true,
  }),
  {
    name: 'gcf-telegram-devbot/ignores',
    ignores: ['.*', 'coverage/**/*', 'dist/**/*'],
  },
  {
    name: 'gcf-telegram-devbot/js',
    files: ['**/*.{cjs,js,mjs}', '**/*.{ts,mts}'],
    rules: {
      '@stylistic/space-before-function-paren': ['error', 'always'],
      '@stylistic/comma-dangle': ['error', 'always-multiline'],
      '@stylistic/function-call-spacing': ['error', 'never'],
      '@stylistic/multiline-ternary': 'off',
      '@stylistic/object-property-newline': ['error', { allowAllPropertiesOnSameLine: true }],
      'multiline-ternary': 'off',
      'no-void': ['error', { allowAsStatement: true }],
    },
  },
])
