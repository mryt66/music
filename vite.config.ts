import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  base: '/music/',
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
  },
  publicDir: 'public',
});
