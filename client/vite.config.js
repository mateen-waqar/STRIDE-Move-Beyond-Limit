import { copyFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/** Vercel answers unknown addresses with 404.html and a real "not found" status. */
function notFoundPage() {
  return {
    name: 'not-found-page',
    apply: 'build',
    writeBundle: ({ dir }) => copyFileSync(resolve(dir, 'index.html'), resolve(dir, '404.html')),
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), notFoundPage()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
});
