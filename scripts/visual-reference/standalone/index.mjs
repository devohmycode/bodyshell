// Build an isolated entry with the generated project's own Vite config and dependencies.
import assert from "node:assert/strict";
import { copyFile, mkdtemp, rm } from "node:fs/promises";
import { basename, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

export async function standalone(project, stack) {
  assert(stack === "vue" || stack === "react", "Expected react or vue");
  const vite = await import(pathToFileURL(join(project, "node_modules/vite/dist/node/index.js")));
  const folder = await mkdtemp(join(project, "reference-"));
  const outDir = join(folder, "build");
  let host;
  async function close() {
    try { await host?.close(); }
    finally { await rm(folder, { recursive: true, force: true, maxRetries: 3 }); }
  }
  try {
    await copyFile(new URL("../cases.json", import.meta.url), join(folder, "cases.json"));
    for (const file of ["index.html", "example.js", "example.css", stack + ".js"]) {
      await copyFile(new URL(file, import.meta.url), join(folder, file === stack + ".js" ? "main.js" : file));
    }
    const input = join(folder, "index.html");
    await vite.build({ root: project, logLevel: "error", build: { outDir, rolldownOptions: { input } } });
    host = await vite.preview({ root: project, configFile: false, build: { outDir },
      preview: { host: "127.0.0.1", port: 0 } });
    const url = "http://127.0.0.1:" + host.httpServer.address().port + "/" + basename(folder) + "/";
    return { url, close };
  } catch (error) {
    await close();
    throw error;
  }
}

// node scripts/visual-reference/standalone/index.mjs out/demo/react react
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { url, close } = await standalone(resolve(process.argv[2]), process.argv[3]);
  console.log(url + "?theme=light", url + "?theme=dark");
  process.once("SIGINT", close);
  process.once("SIGTERM", close);
}
