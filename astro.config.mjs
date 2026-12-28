import { defineConfig } from 'astro/config';

const porta = process.env.CONTATO_PORTA || '8798';
export default defineConfig({
  site: process.env.PUBLIC_SITE_URL || process.env.URL || undefined,
  output: 'static',
  build: { inlineStylesheets: 'auto' },
  devToolbar: { enabled: false },
  vite: { server: { proxy: { '/api': `http://127.0.0.1:${porta}` } }, preview: { proxy: { '/api': `http://127.0.0.1:${porta}` } }, build: { chunkSizeWarningLimit: 700 } },
});
