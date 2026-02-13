import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    outDir: 'dist',
    modulePreload: false,
    cssCodeSplit: false,
  },
  assetsInclude: ['**/*.md'],
  server: {
    proxy: {
      '/api/tts': {
        target: 'http://localhost:5001',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/tts/, ''),
      },
    },
  },
})
