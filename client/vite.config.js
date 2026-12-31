import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  server: {
    host: 'localhost',
    port: 5174,
    strictPort: true,
    // Same-origin requests to the Express API, so no CORS setup is needed.
    proxy: {
      '/api': { target: 'http://127.0.0.1:3001' },
    },
  },
});
