import { readFileSync } from "node:fs";

import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const { version } = JSON.parse(
  readFileSync(new URL("./package.json", import.meta.url), "utf8"),
) as { version: string };

export default defineConfig({
  // Relative addresses: the built page also loads from the Electron shell's own protocol.
  base: "./",
  plugins: [react(), tailwindcss()],
  define: { __APP_VERSION__: JSON.stringify(version) },
  server: { host: "127.0.0.1", port: 5173, strictPort: true },
  // Vite warns past 500 kB, a size that matters for a page downloaded over the network. The desktop shell reads
  // these files from disk, and the pages load when first opened (src/router.ts); the gallery alone weighs about
  // 1.2 MB, so the warning comes past 1.5 MB.
  build: { chunkSizeWarningLimit: 1500 },
});
