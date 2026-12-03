import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Le client React vit dans client/ ; son build est écrit dans dist/client,
// d'où NestJS le sert en production (une seule application, un seul processus).
export default defineConfig({
  root: fileURLToPath(new URL('./client', import.meta.url)),
  plugins: [react()],
  build: {
    outDir: fileURLToPath(new URL('./dist/client', import.meta.url)),
    emptyOutDir: true,
  },
  server: {
    port: 5173,
    proxy: {
      // En développement seulement : /api est redirigé vers NestJS.
      // 127.0.0.1 et non localhost : l'API écoute en IPv4 et localhost peut se résoudre en IPv6.
      '/api': 'http://127.0.0.1:3000',
    },
  },
});
