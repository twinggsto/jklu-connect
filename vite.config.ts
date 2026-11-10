import { defineConfig, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

// Vite middleware plugin to ensure SPA client routes rewrite to index.html
// and do not collide with legacy prototype .html files in the workspace root
const spaFallbackPlugin = (): Plugin => ({
  name: 'spa-fallback',
  configureServer(server) {
    server.middlewares.use((req, _res, next) => {
      if (
        req.url &&
        !req.url.includes('.') &&
        !req.url.startsWith('/@') &&
        !req.url.startsWith('/api') &&
        !req.url.startsWith('/node_modules')
      ) {
        req.url = '/index.html';
      }
      next();
    });
  },
});

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), spaFallbackPlugin()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
    host: true,
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: true,
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom', 'react-router-dom'],
          'vendor-three': ['three'],
          'vendor-query': ['@tanstack/react-query'],
        },
      },
    },
  },
});
