import { defineConfig } from 'vite';

// The site lives in web/, and everything in data/ is published as-is,
// so the raw database is public at <site>/venues.json.
export default defineConfig({
  root: 'web',
  publicDir: '../data',
  base: './',
  build: { outDir: '../dist', emptyOutDir: true },
  test: { root: '.', include: ['tests/**/*.test.ts'], globals: true },
});
