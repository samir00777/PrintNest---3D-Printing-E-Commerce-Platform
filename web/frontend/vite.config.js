// Vite config for the PrintNest frontend: shop, customer pages and admin in
// one app (dev server on port 5173).
import { fileURLToPath, URL } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [tailwindcss()],
  // Read the one .env file in the project root (shared with the backend).
  // Only VITE_ variables reach the browser, so Django's secret stays hidden.
  envDir: fileURLToPath(new URL('../..', import.meta.url)),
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
