import { defineConfig } from 'vite';

// Relative paths, so the build works on any host or sub-path.
export default defineConfig({
  base: './',
  build: { chunkSizeWarningLimit: 800 }
});
