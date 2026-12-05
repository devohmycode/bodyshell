// The Electron shell: one window around the page. Built, the page is served
// from the app's own protocol (`app://bodyshell/`, the files of dist/); in
// development, from Vite's server (scripts/electron-dev.mjs gives its
// address). The window has no title bar on Windows and Linux: the page's top
// row drags it and the system's buttons sit over it. On Windows 11 it can
// draw Mica or Acrylic behind the page (the `windowMaterial` preference).
import { release } from "node:os";
import { join, normalize, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { app, BrowserWindow, ipcMain, nativeTheme, net, protocol, shell } from "electron";

import { DESKTOP_CHANNELS, type DesktopInfo, readDesktopTheme } from "../src/desktopBridge.ts";
// @bodyshell:if files
import { handleFileRequests } from "./files.ts";
// @bodyshell:end

const SCHEME = "app";
const HOST = "bodyshell";
const ORIGIN = `${SCHEME}://${HOST}`;
/** The built page, beside this bundle (dist-electron/). */
const DIST = fileURLToPath(new URL("../dist/", import.meta.url));
const PRELOAD = fileURLToPath(new URL("./preload.cjs", import.meta.url));

/** Vite's server, in development only, and only on this computer. */
const devUrl = (): string | undefined => {
  const given = process.env["BODYSHELL_DEV_URL"];
  if (app.isPackaged || given === undefined) return undefined;
  return /^http:\/\/(?:127\.0\.0\.1|localhost):\d+\/$/.test(given) ? given : undefined;
};
const DEV_URL = devUrl();
const PAGE = DEV_URL ?? `${ORIGIN}/index.html`;

/** The page's background and text (src/index.css): before the first paint, and behind the window's buttons. */
const COLORS = {
  light: { background: "#fdfdfe", symbols: "#0e0f14" },
  dark: { background: "#070709", symbols: "#f1f2f4" },
};
/**
 * Windows and Linux draw no title bar: the page's top drags the window and
 * the system's buttons sit over it. macOS keeps its own.
 */
const TITLE_BAR_OVERLAY = process.platform !== "darwin";
/**
 * The window can draw Mica or Acrylic behind the page: Windows 11 22H2
 * (build 22621) or later, where Electron's `backgroundMaterial` works.
 */
const MATERIALS = process.platform === "win32" && Number(release().split(".")[2] ?? 0) >= 22621;
/** Fully transparent: the window's colour under a material, which the page lets show through. */
const CLEAR = "#00000000";
/** The height of the page's top row (src/Layout.tsx). */
const TITLE_BAR_HEIGHT = 40;

// Before the app is ready: the protocol behaves as https does (storage, fetch).
protocol.registerSchemesAsPrivileged([
  { scheme: SCHEME, privileges: { standard: true, secure: true, supportFetchAPI: true } },
]);

/** Whether a request comes from one of the app's own pages. */
function isAppPage(url: string | undefined): boolean {
  if (url === undefined) return false;
  return url.startsWith(`${ORIGIN}/`) || (DEV_URL !== undefined && url.startsWith(DEV_URL));
}

/** A file of dist/ for an address of the app's protocol; nothing outside that folder. */
function servePage(request: Request): Response | Promise<Response> {
  const { host, pathname } = new URL(request.url);
  if (host !== HOST) return new Response(null, { status: 404 });
  const path = normalize(join(DIST, decodeURIComponent(pathname)));
  if (!path.startsWith(DIST.endsWith(sep) ? DIST : DIST + sep)) {
    return new Response(null, { status: 404 });
  }
  // A file that is not there answers 404, as a server would.
  return net.fetch(pathToFileURL(path).toString()).catch(() => new Response(null, { status: 404 }));
}

/** Links leave the app for the system's browser; nothing else leaves at all. */
function openOutside(url: string): void {
  if (/^https?:\/\//i.test(url)) void shell.openExternal(url);
}

/** A window of the app's pages: sandboxed, isolated, with the preload script and nothing else. */
function windowOptions(): Electron.BrowserWindowConstructorOptions {
  const colors = nativeTheme.shouldUseDarkColors ? COLORS.dark : COLORS.light;
  return {
    width: 1280,
    height: 820,
    minWidth: 640,
    minHeight: 480,
    title: "Bodyshell React",
    show: false,
    backgroundColor: colors.background,
    ...(TITLE_BAR_OVERLAY
      ? {
          titleBarStyle: "hidden" as const,
          titleBarOverlay: {
            color: colors.background,
            symbolColor: colors.symbols,
            height: TITLE_BAR_HEIGHT,
          },
        }
      : {}),
    webPreferences: {
      preload: PRELOAD,
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      webviewTag: false,
      spellcheck: false,
    },
  };
}

function openWindow(): BrowserWindow {
  const window = new BrowserWindow(windowOptions());
  window.once("ready-to-show", () => window.show());
  window.webContents.setWindowOpenHandler(({ url }) => {
    openOutside(url);
    return { action: "deny" };
  });
  window.webContents.on("will-navigate", (event, url) => {
    if (isAppPage(url)) return;
    event.preventDefault();
    openOutside(url);
  });
  void window.loadURL(PAGE);
  return window;
}

function handleRequests(): void {
  ipcMain.handle(DESKTOP_CHANNELS.getInfo, (event): DesktopInfo => {
    if (!isAppPage(event.senderFrame?.url)) throw new Error("Refused: not a page of the app.");
    return { titleBarOverlay: TITLE_BAR_OVERLAY, materials: MATERIALS };
  });
  ipcMain.handle(DESKTOP_CHANNELS.setTheme, (event, ...args: Array<unknown>) => {
    if (!isAppPage(event.senderFrame?.url)) throw new Error("Refused: not a page of the app.");
    const theme = readDesktopTheme(args[0]);
    if (theme === undefined) throw new Error("Refused: not a theme.");
    const window = BrowserWindow.fromWebContents(event.sender);
    if (window === null) return;
    // A material shows only through a clear window: the page then paints
    // its own background, translucent (src/index.css, `data-material`).
    const material = MATERIALS ? (theme.material ?? "none") : "none";
    const background = material === "none" ? theme.background : CLEAR;
    if (MATERIALS) window.setBackgroundMaterial(material);
    window.setBackgroundColor(background);
    if (TITLE_BAR_OVERLAY) {
      window.setTitleBarOverlay({ color: background, symbolColor: theme.foreground });
    }
  });
}

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

void app.whenReady().then(() => {
  protocol.handle(SCHEME, servePage);
  handleRequests();
  // @bodyshell:if files
  handleFileRequests(isAppPage);
  // @bodyshell:end
  openWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) openWindow();
  });
});
