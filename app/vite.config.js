import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      // Local dev: run the Functions host on 7071 (`func start` in /api)
      '/api': 'http://localhost:7071',
    },
  },
});
