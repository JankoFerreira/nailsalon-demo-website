import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// GitHub Pages (demo mode) is served from /nailsalon-demo-website/.
// The live server build sets VITE_BASE=/ and VITE_API_URL=/api.
export default defineConfig({
  base: process.env.VITE_BASE ?? '/nailsalon-demo-website/',
  plugins: [react()],
  server: {
    proxy: { '/api': 'http://localhost:3000' },
  },
});
