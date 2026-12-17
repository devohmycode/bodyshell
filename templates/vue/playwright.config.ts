// The tests of the base components (tests/components): the Components page, served by Vite, in
// Playwright's Chromium. `npm run test:components` runs them; so does the project's verification.
import { execFileSync } from 'node:child_process'
import { defineConfig, devices } from '@playwright/test'

// A free port for the dev server, found once by the runner: its workers inherit it, and two
// projects can be tested at once.
process.env.COMPONENTS_PORT ??= execFileSync(process.execPath, [
  '-e',
  "const s = require('node:net').createServer().listen(0, '127.0.0.1', () => { process.stdout.write(String(s.address().port)); s.close(); });",
]).toString()
const origin = `http://127.0.0.1:${process.env.COMPONENTS_PORT}`
// The command parity page, built for production and served apart (tests/components/command-parity/vite.config.ts).
process.env.PARITY_PORT ??= execFileSync(process.execPath, [
  '-e',
  "const s = require('node:net').createServer().listen(0, '127.0.0.1', () => { process.stdout.write(String(s.address().port)); s.close(); });",
]).toString()
const parityOrigin = `http://127.0.0.1:${process.env.PARITY_PORT}`
const parityConfig = 'tests/components/command-parity/vite.config.ts'

export default defineConfig({
  testDir: 'tests/components',
  fullyParallel: true,
  projects: [
    // The page once, before the tests run side by side: the first visit may build it.
    { name: 'warm-up', testMatch: /warm-up\.setup\.ts/, expect: { timeout: 60_000 }, timeout: 180_000 },
    { name: 'components', testMatch: /\.spec\.ts/, testIgnore: /command-parity\.spec\.ts/, dependencies: ['warm-up'] },
    // Measure the large palette without competing gallery workers, in the production build.
    {
      name: 'commands',
      testMatch: /command-parity\.spec\.ts/,
      workers: 1,
      dependencies: ['components'],
      use: { baseURL: parityOrigin },
    },
  ],
  forbidOnly: Boolean(process.env.CI),
  reporter: 'list',
  use: {
    ...devices['Desktop Chrome'],
    baseURL: origin,
    locale: 'en-US',
    colorScheme: 'light',
    actionTimeout: 10_000,
    trace: 'retain-on-failure',
  },
  webServer: [
    {
      command: `npm run dev -- --host 127.0.0.1 --port ${process.env.COMPONENTS_PORT} --strictPort`,
      url: origin,
      timeout: 120_000,
    },
    {
      command: `npx vite build -c ${parityConfig} --logLevel warn && npx vite preview -c ${parityConfig} --host 127.0.0.1 --port ${process.env.PARITY_PORT} --strictPort`,
      url: `${parityOrigin}/tests/components/command-parity/index.html`,
      timeout: 120_000,
    },
  ],
})
