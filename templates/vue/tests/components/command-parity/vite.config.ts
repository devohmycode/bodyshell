// The command parity page built as the app ships: its time budgets are the user's, not those of Vue's development
// build, whose checks make the first search twice as slow. Served by `vite preview` (playwright.config.ts).
import { defineConfig, mergeConfig } from 'vite'
import app from '../../../vite.config.ts'

export default mergeConfig(
  app,
  defineConfig({
    build: {
      outDir: 'node_modules/.command-parity',
      emptyOutDir: true,
      rollupOptions: { input: 'tests/components/command-parity/index.html' },
    },
  }),
)
