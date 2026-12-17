// In a generated full React project, run npm install and npm run electron:build first.
import { access, mkdtemp, rm } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";

export async function launchElectron({ project, playwright, software }) {
  for (const asset of ["dist/index.html", "dist-electron/main.mjs", "dist-electron/preload.cjs"]) {
    await access(join(project, asset));
  }
  const executablePath = createRequire(join(project, "package.json"))("electron");
  const profile = await mkdtemp(join(tmpdir(), "effects-electron-"));
  const args = [`--user-data-dir=${profile}`];
  if (software) args.push("--disable-gpu");
  const env = { ...process.env };
  // The generated shell reads a project-specific development server variable.
  for (const key of Object.keys(env)) if (key.endsWith("_DEV_URL")) delete env[key];
  delete env.ELECTRON_RUN_AS_NODE;

  let app;
  async function close() {
    try {
      await app?.close();
    } finally {
      await rm(profile, { recursive: true, force: true, maxRetries: 5 });
    }
  }
  try {
    app = await playwright._electron.launch({ executablePath, cwd: project, args: [...args, project], env });
    const page = await app.firstWindow();
    await page.waitForURL(url => url.protocol === "app:" && url.pathname === "/index.html");
    return { page, close };
  } catch (error) {
    await close();
    throw error;
  }
}
