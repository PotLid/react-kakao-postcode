import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'node:path'

export default defineConfig({
  base: '/react-kakao-postcode/',
  plugins: [react()],
  resolve: {
    alias: { 'react-kakao-postcode': path.resolve(import.meta.dirname, '../src/index.tsx') },
    // The linked library source and the demo must use the same React instance.
    dedupe: ['react', 'react-dom'],
  },
  build: {
    outDir: 'dist',
  },
})
