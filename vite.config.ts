import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  // Relative paths: GitHub Pages serves the site from a sub-folder.
  base: './',
  plugins: [react()],
  // iOS 16.4 is the oldest target (tech.md).
  build: { target: ['es2022', 'safari16.4'] },
});
