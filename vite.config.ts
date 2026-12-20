import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

const fromRoot = (path: string) => fileURLToPath(new URL(path, import.meta.url));

/**
 * One Vite build, three entry points (see docs/decisions/0005-plain-vite-multi-entry-build.md):
 * - popup:          the toolbar popup page
 * - banner:         the page shown in place of a blocked site
 * - service-worker: the background script; must be emitted at a fixed path for the manifest
 *
 * public/manifest.json and public/icons are copied to dist/ unchanged.
 */
export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    target: 'es2022',
    // Extension pages load from chrome-extension://, where the preload polyfill is unnecessary.
    modulePreload: { polyfill: false },
    rolldownOptions: {
      input: {
        popup: fromRoot('src/popup/index.html'),
        banner: fromRoot('src/banner/index.html'),
        'service-worker': fromRoot('src/background/service-worker.ts'),
      },
      output: {
        entryFileNames: (chunk) =>
          chunk.name === 'service-worker' ? 'service-worker.js' : 'assets/[name]-[hash].js',
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash][extname]',
        // Readable vendor chunks. React is only pulled in by the UI pages, never the worker.
        codeSplitting: {
          groups: [
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
            { name: 'zod', test: /node_modules[\\/]zod[\\/]/ },
          ],
        },
      },
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
