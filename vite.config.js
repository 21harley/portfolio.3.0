import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // three.js (~900 kB) va en un chunk lazy aparte (HeroScene), no bloquea la carga inicial.
  build: { chunkSizeWarningLimit: 1000 },
});
