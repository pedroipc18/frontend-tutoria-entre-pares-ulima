import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ command }) => ({
  plugins: [react()],
  // En local (npm run dev) usa '/'; en build de producción usa el subpath de GitHub Pages
  base:
    command === 'serve'
      ? '/'
      : process.env.VITE_BASE_PATH || '/frontend-tutoria-entre-pares-ulima/',
}));
