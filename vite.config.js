import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from 'tailwindcss';
import autoprefixer from 'autoprefixer';
import { loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
  plugins: [react()],
  css: {
    postcss: {
      plugins: [
        tailwindcss(),
        autoprefixer(),
      ],
    },
  },
  server: {
    port: 5173,
    open: false,
    proxy: env.SMARTCHAIN_CORE_TOKEN ? {
      '/api/core': {
        target: 'https://backend-production-6258b.up.railway.app',
        changeOrigin: true,
        rewrite: path => path.replace(/^\/api\/core/, '/api'),
        headers: { Authorization: `Bearer ${env.SMARTCHAIN_CORE_TOKEN}` }
      }
    } : undefined,
  },
};
});
