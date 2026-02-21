import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'url'
import path from 'path'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  // Resolve root relative to this config file, not the CWD of the process
  root: __dirname,
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      // Proxy /auth and /api requests to the Express server during development
      '/auth': { target: 'http://localhost:3001', changeOrigin: true },
      '/api': { target: 'http://localhost:3001', changeOrigin: true },
    },
  },
  build: {
    outDir: '../dist-client',
    emptyOutDir: true,
  },
})
