import { defineConfig, type Rolldown } from 'tsdown'

// dist/ is the deploy source; no dependencies, so GCF skips `npm install`
const distPackageJson: Rolldown.Plugin = {
  name: 'dist-package-json',
  generateBundle () {
    this.emitFile({
      type: 'asset',
      fileName: 'package.json',
      source: `${JSON.stringify({ type: 'module', main: 'index.js', engines: { node: '>=26' } }, null, 2)}\n`,
    })
  },
}

export default defineConfig({
  deps: { alwaysBundle: [/./], onlyBundle: false }, // bundle all dependencies into dist/index.js
  entry: ['src/index.ts'],
  format: 'esm',
  outExtensions: () => ({ js: '.js' }),
  platform: 'node',
  plugins: [distPackageJson],
  sourcemap: true,
  target: 'node26',
})
