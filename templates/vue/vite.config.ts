import { fileURLToPath, URL } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  // Keeps Rust errors readable when the app runs through `tauri dev`.
  clearScreen: false,
  server: {
    // The Tauri shell loads this exact address (src-tauri/tauri.conf.json).
    host: '127.0.0.1',
    port: 1420,
    strictPort: true,
    watch: {
      ignored: ['**/src-tauri/**'],
    },
  },
  build: {
    // Vite warns past 500 kB, a size that matters for a page downloaded over the network. The Tauri shell reads
    // these files from disk, and the pages load when first opened (src/router.ts); the gallery alone weighs about
    // 1.2 MB, so the warning comes past 1.5 MB.
    chunkSizeWarningLimit: 1500,
  },
})
