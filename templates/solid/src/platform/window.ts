// The window of the optional Tauri shell: its buttons and its colour. In a
// plain browser `isTauri` is false and nothing here is called; the Tauri API
// loads only in the shell.
import type { Look } from "../theme/theme.ts";

export const isTauri = typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

async function currentWindow() {
  const { getCurrentWindow } = await import("@tauri-apps/api/window");
  return getCurrentWindow();
}

export async function minimizeWindow(): Promise<void> {
  await (await currentWindow()).minimize();
}

export async function toggleMaximizeWindow(): Promise<void> {
  await (await currentWindow()).toggleMaximize();
}

export async function closeWindow(): Promise<void> {
  await (await currentWindow()).close();
}

/** The window takes the page's background: what shows while it opens or resizes. */
export async function tellWindow(look: Look): Promise<void> {
  await (await currentWindow()).setBackgroundColor(look.background);
}
