import { defineConfig } from 'vite';
import path from 'path';

export default defineConfig({
  root: path.resolve(__dirname, 'static'),
  base: '/static/',
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: path.resolve(__dirname, 'dist_vite'),
    emptyOutDir: true,
    rollupOptions: {
      input: path.resolve(__dirname, 'static/index.html'),
    },
  },
});
