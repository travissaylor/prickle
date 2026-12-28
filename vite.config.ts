import { defineConfig } from 'vite';

export default defineConfig({
  base: '/prickle/',
  build: { target: 'es2022', chunkSizeWarningLimit: 700 },
});
