import { defineConfig } from 'tsup'

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm', 'cjs'],
  dts: true,
  sourcemap: true,
  clean: true,
  external: ['react', 'react-dom'],
  // No `treeshake`: its Rollup pass strips the 'use client' banner. esbuild still tree-shakes.
  target: 'es2022',
  banner: { js: "'use client';" },
  outExtension({ format }) {
    return { js: format === 'esm' ? '.mjs' : '.cjs' }
  },
})
