// The Electron shell's bridge (electron/preload.ts), when this page runs in
// one of its windows: the main process says whether the window has a title
// bar and can draw a material; the page tells it its theme. In a browser
// there is no bridge, and everything here answers so.

import {
  DESKTOP_BRIDGE,
  type DesktopBridge,
  type DesktopInfo,
  type DesktopTheme,
} from "./desktopBridge.ts";

type Host = Partial<Record<typeof DESKTOP_BRIDGE, DesktopBridge>>;

/** What the desktop app says, or undefined outside it. */
export async function desktopInfo(host: Host = window as never): Promise<DesktopInfo | undefined> {
  const bridge = host[DESKTOP_BRIDGE];
  if (bridge === undefined) return undefined;
  const answer = await bridge.getInfo();
  const info =
    typeof answer === "object" && answer !== null ? (answer as Record<string, unknown>) : {};
  return {
    titleBarOverlay: info["titleBarOverlay"] === true,
    materials: info["materials"] === true,
  };
}

/** Gives the window the page's colours: its background, and its buttons without a title bar. */
export function tellTheme(theme: DesktopTheme, host: Host = window as never): void {
  // A window that missed it keeps the system's colours: nothing to tell the user.
  host[DESKTOP_BRIDGE]?.setTheme(theme).catch(() => {});
}

/** Marks the page as the app's, from what the main process said. */
export function markDesktop(info: DesktopInfo, root: HTMLElement = document.documentElement): void {
  if (info.titleBarOverlay) root.dataset["titleBar"] = "overlay";
  if (info.materials) root.dataset["materials"] = "supported";
}

/** The window draws Mica or Acrylic behind the page when asked: the desktop app on Windows 11. */
export const hasMaterials = (): boolean =>
  typeof document !== "undefined" && document.documentElement.dataset["materials"] === "supported";

/** The window has no title bar: the page's top row holds the system's buttons (index.css). */
export const hasTitleBarOverlay = (): boolean =>
  typeof document !== "undefined" && document.documentElement.dataset["titleBar"] === "overlay";
