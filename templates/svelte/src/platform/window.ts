/**
 * Window controls for the optional Tauri shell.
 * In a plain browser `isTauri` is false and nothing here is called.
 */
export const isTauri = '__TAURI_INTERNALS__' in window

async function currentWindow() {
  const { getCurrentWindow } = await import('@tauri-apps/api/window')
  return getCurrentWindow()
}

export async function minimizeWindow() {
  await (await currentWindow()).minimize()
}

export async function toggleMaximizeWindow() {
  await (await currentWindow()).toggleMaximize()
}

export async function closeWindow() {
  await (await currentWindow()).close()
}
