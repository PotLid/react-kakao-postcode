import { build, context } from 'esbuild'
import { copyFile } from 'node:fs/promises'

const watch = process.argv.includes('--watch')

for (const [format, outfile] of [['cjs', 'dist/index.js'], ['esm', 'dist/index.mjs']]) {
  const options = {
    entryPoints: ['src/index.tsx'],
    bundle: true,
    external: ['react'],
    target: 'es2018',
    minify: true,
    sourcemap: true,
    format,
    outfile,
  }
  if (watch) await (await context(options)).watch()
  else await build(options)
}

// NodeNext resolves ES modules and CommonJS declarations separately.
if (!watch) await copyFile('dist/index.d.ts', 'dist/index.d.mts')
