// Vite config for the PrintNest user panel (dev server on port 5174).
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
    port: 5174,
    strictPort: true, // fail loudly instead of silently moving to another port
    fs: {
      // shared-ui lives outside this app's folder; let the dev server read it.
      allow: ['..'],
    },
  },
});
