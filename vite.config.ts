import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

const root = (p: string) => fileURLToPath(new URL(p, import.meta.url));

/**
 * Builds three entry points into a single MV3-compatible bundle:
 *  - popup.html    → the extension popup (React)
 *  - options.html  → the options page for API credentials (React)
 *  - background.js → the MV3 service worker (kept at a stable file name
 *                    so manifest.json can reference it directly)
 */
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': root('./src'),
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: false,
    rollupOptions: {
      input: {
        popup: root('./popup.html'),
        options: root('./options.html'),
        background: root('./src/background/index.ts'),
      },
      output: {
        entryFileNames: (chunk) =>
          chunk.name === 'background' ? 'background.js' : 'assets/[name]-[hash].js',
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash][extname]',
      },
    },
  },
});
