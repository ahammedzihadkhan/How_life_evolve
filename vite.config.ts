import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ isSsrBuild }) => ({
  base: './',
  plugins: [react(), tailwindcss()],
  server: {
    watch: {
      ignored: ['**/books/**', '**/server/data/**', '**/server/uploads/**'],
    },
    proxy: {
      '/api': 'http://127.0.0.1:4000',
      '/uploads': 'http://127.0.0.1:4000',
    },
  },
  build: isSsrBuild
    ? undefined
    : {
        rollupOptions: {
          output: {
            manualChunks(id) {
              const norm = id.replace(/\\/g, '/');
              if (norm.includes('node_modules/react') || norm.includes('node_modules/react-dom')) {
                return 'vendor-react';
              }
              if (norm.includes('node_modules/katex')) {
                return 'vendor-katex';
              }
              if (norm.includes('node_modules/lucide-react')) {
                return 'vendor-icons';
              }
              if (norm.includes('/src/data/bn/')) {
                return 'data-bn';
              }
              if (norm.includes('/src/data/')) {
                return 'data-en';
              }
              if (norm.includes('/content/')) {
                return 'content-bundles';
              }
            },
          },
        },
      },
}));
