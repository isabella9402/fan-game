import react from '@vitejs/plugin-react';
import { existsSync } from 'node:fs';
import { defineConfig } from 'vite';

export default defineConfig({
  // Relative paths: GitHub Pages serves the site from a sub-folder.
  base: './',
  plugins: [react()],
  // iOS 16.4 is the oldest target (tech.md).
  build: {
    target: ['es2022', 'safari16.4'],
    // walk.html is the walk test and old.html the grey-box prototype, published beside the game.
    rollupOptions: { input: ['index.html', 'walk.html', 'old.html'].filter((page) => existsSync(new URL(page, import.meta.url))) },
  },
});
