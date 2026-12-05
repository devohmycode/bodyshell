import { readFileSync } from "node:fs";

import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import solid from "vite-plugin-solid";

const { version } = JSON.parse(
  readFileSync(new URL("./package.json", import.meta.url), "utf8"),
) as { version: string };

export default defineConfig({
  // Relative addresses: the built page loads from any folder, and from the desktop shell.
  base: "./",
  plugins: [solid(), tailwindcss()],
  define: { __APP_VERSION__: JSON.stringify(version) },
  // @bodyshell:if desktop
  // Keeps Rust errors readable when the app runs through `tauri dev`.
  clearScreen: false,
  // @bodyshell:end
  server: {
    host: "127.0.0.1",
    // @bodyshell:if desktop
    // The Tauri shell loads this exact address (src-tauri/tauri.conf.json).
    // @bodyshell:end
    port: 1420,
    strictPort: true,
    // @bodyshell:if desktop
    watch: { ignored: ["**/src-tauri/**"] },
    // @bodyshell:end
  },
});
