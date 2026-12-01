import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// En développement, les appels /api sont redirigés vers le backend NestJS.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      // 127.0.0.1 et non localhost : l'API écoute en IPv4 et localhost peut se résoudre en IPv6.
      '/api': 'http://127.0.0.1:3000',
    },
  },
});
