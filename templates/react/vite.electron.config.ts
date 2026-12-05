import { defineConfig } from "vite";

// Two bundles for Electron, everything but Electron itself inside: the main
// process (an ES module, dist-electron/main.mjs), then the windows' preload
// script (dist-electron/preload.cjs: a sandboxed preload cannot be a module).
// `vite build -c vite.electron.config.ts` builds the first, adding
// `--mode preload` the second.
export default defineConfig(({ mode }) => {
  const preload = mode === "preload";
  return {
    publicDir: false,
    build: {
      ssr: preload ? "electron/preload.ts" : "electron/main.ts",
      outDir: "dist-electron",
      // The preload build comes second: keep the main process's bundle.
      emptyOutDir: !preload,
      // Electron 45 runs Node 24 in its main process.
      target: "node24",
      rolldownOptions: {
        external: ["electron"],
        output: preload
          ? { format: "cjs", entryFileNames: "preload.cjs" }
          : { format: "es", entryFileNames: "main.mjs" },
      },
    },
    ssr: { noExternal: true },
  };
});
