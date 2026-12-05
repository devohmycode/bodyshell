// What the page and the Electron shell agree on: the name of the bridge the
// preload script exposes, its IPC channels, and what crosses them. Pure: the
// page (desktop.ts) and the shell (electron/) both import it.

/** What the page gives the window: its appearance, its colours, its material. */
export interface DesktopTheme {
  readonly dark: boolean;
  /** `#rrggbb`. */
  readonly background: string;
  /** `#rrggbb`. */
  readonly foreground: string;
  readonly material?: "mica" | "acrylic";
}

/** What the main process says of the window. */
export interface DesktopInfo {
  /** The window has no title bar: the page's top row drags it. */
  readonly titleBarOverlay: boolean;
  /** The window can draw Mica or Acrylic behind the page (Windows 11 22H2 or later). */
  readonly materials: boolean;
}

/** The functions the preload script exposes as `window.bodyshellDesktop`. */
export interface DesktopBridge {
  readonly getInfo: () => Promise<unknown>;
  readonly setTheme: (theme: DesktopTheme) => Promise<void>;
}

export const DESKTOP_BRIDGE = "bodyshellDesktop";

export const DESKTOP_CHANNELS = {
  getInfo: "bodyshell:get-info",
  setTheme: "bodyshell:set-theme",
} as const;

const OPAQUE = /^#[0-9a-fA-F]{6}$/;

/** A theme as the page sent it, checked: undefined for anything else. */
export function readDesktopTheme(value: unknown): DesktopTheme | undefined {
  if (typeof value !== "object" || value === null) return undefined;
  const { dark, background, foreground, material } = value as Record<string, unknown>;
  if (typeof dark !== "boolean") return undefined;
  if (typeof background !== "string" || !OPAQUE.test(background)) return undefined;
  if (typeof foreground !== "string" || !OPAQUE.test(foreground)) return undefined;
  if (material !== undefined && material !== "mica" && material !== "acrylic") return undefined;
  return { dark, background, foreground, ...(material === undefined ? {} : { material }) };
}
