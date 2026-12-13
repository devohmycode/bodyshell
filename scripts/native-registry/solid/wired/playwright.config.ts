// The showcase's tests: the built page, served by `vite preview`, in Playwright's Chromium.
import { execFileSync } from "node:child_process";

import { defineConfig, devices } from "@playwright/test";

// A free port, found once by the runner: its workers inherit it.
process.env["SHOWCASE_PORT"] ??= execFileSync(process.execPath, [
  "-e",
  "const s = require('node:net').createServer().listen(0, '127.0.0.1', () => { process.stdout.write(String(s.address().port)); s.close(); });",
]).toString();
const origin = `http://127.0.0.1:${process.env["SHOWCASE_PORT"]}`;

export default defineConfig({
  testDir: "tests",
  fullyParallel: true,
  forbidOnly: Boolean(process.env["CI"]),
  reporter: "list",
  use: {
    ...devices["Desktop Chrome"],
    baseURL: origin,
    locale: "en-US",
    colorScheme: "light",
    actionTimeout: 10_000,
  },
  webServer: {
    command: `npx vite preview --host 127.0.0.1 --port ${process.env["SHOWCASE_PORT"]} --strictPort`,
    url: origin,
    timeout: 120_000,
  },
});
