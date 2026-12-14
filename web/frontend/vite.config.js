// Vite config for the PrintNest frontend: shop, customer pages and admin in
// one app (dev server on port 5173).
import { fileURLToPath, URL } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [tailwindcss()],
  resolve: {
    alias: {
      // import { Button } from '@shared/components/Button.js'
      '@shared': fileURLToPath(new URL('../shared-ui', import.meta.url)),
    },
  },
  server: {
    port: 5173,
    strictPort: true, // fail loudly instead of silently moving to another port
    fs: {
      // shared-ui lives outside this app's folder; let the dev server read it.
      allow: ['..'],
    },
  },
});
