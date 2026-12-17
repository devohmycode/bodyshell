// Windows, generated Vue full project: npm run tauri:build -- --debug --no-bundle
// Use tauri build, not tauri dev: the webview must load the embedded Vite build.
import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

async function until(description, exited, probe) {
  const end = Date.now() + 30_000;
  while (Date.now() < end) {
    const result = await probe();
    if (result) return result;
    await Promise.race([sleep(100), exited.then(reason => { throw reason; })]);
  }
  throw new Error(`Timed out waiting for ${description}`);
}

// Chromium puts the browser endpoint in its own user directory when it chooses
// the port. Never connect to a pre-existing Edge or another test's webview.
async function endpoint(profile) {
  const file = join(profile, "EBWebView", "DevToolsActivePort");
  const value = await readFile(file, "utf8").catch(error => {
    if (error.code !== "ENOENT") throw error;
    return "";
  });
  const [port, path] = value.trim().split(/\r?\n/);
  if (/^\d+$/.test(port) && path?.startsWith("/devtools/browser/")) {
    return `ws://127.0.0.1:${port}${path}`;
  }
}

export async function launchTauri({ project, playwright, software }) {
  if (process.platform !== "win32") throw new Error("The Tauri benchmark requires WebView2 on Windows");
  const { name } = JSON.parse(await readFile(join(project, "package.json"), "utf8"));
  const exe = join(project, "src-tauri", "target", "debug", `${name}.exe`);
  const profile = await mkdtemp(join(tmpdir(), "tauri-bench-"));
  const child = spawn(exe, [], {
    cwd: project,
    windowsHide: true,
    stdio: "inherit",
    env: {
      ...process.env,
      WEBVIEW2_USER_DATA_FOLDER: profile,
      WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS: "--remote-debugging-port=0" + (software ? " --disable-gpu" : ""),
    },
  });
  const exited = new Promise(resolve => {
    child.once("error", resolve);
    child.once("exit", code => resolve(new Error(`Tauri exited with code ${code}`)));
  });
  let browser;
  async function close() {
    await browser?.close().catch(() => {});
    if (child.pid && child.exitCode === null) child.kill();
    await exited;
    await rm(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  }
  try {
    const url = await until("WebView2 debugging endpoint", exited, () => endpoint(profile));
    browser = await playwright.chromium.connectOverCDP(url);
    const page = await until("embedded Tauri page", exited, () =>
      browser.contexts().flatMap(context => context.pages()).find(page => /^https?:\/\/tauri\.localhost\//.test(page.url()))
    );
    await page.waitForLoadState("load");
    return { page, close };
  } catch (error) {
    await close();
    throw error;
  }
}
