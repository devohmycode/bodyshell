// The Electron shell in development: starts Vite's server, builds the
// shell's two bundles (the main process and the preload script), then opens
// Electron on the server's address. Closing the window stops the server.
import { spawn } from "node:child_process";
import { createRequire } from "node:module";

import { build, createServer } from "vite";

const server = await createServer();
await server.listen();
const url = server.resolvedUrls?.local[0];
if (url === undefined) throw new Error("Vite's server has no local address.");

await build({ configFile: "vite.electron.config.ts" });
await build({ configFile: "vite.electron.config.ts", mode: "preload" });

// Required from Node, the `electron` package is the path of its executable.
const electron = createRequire(import.meta.url)("electron");
const child = spawn(electron, ["."], {
  stdio: "inherit",
  env: { ...process.env, BODYSHELL_DEV_URL: url },
});
child.on("exit", (code) => {
  void server.close().then(() => process.exit(code ?? 0));
});
