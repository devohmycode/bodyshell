// The file browser's requests (the `files` module), in the main process: list
// a folder, the usual places and the drives, read the start of a text file or
// an image for the preview, open a path with the system's app.
// src/files/electronSource.ts asks for them through the preload script.
// Errors start with "missing:" or "denied:" when the page has its own words
// for them. These requests let the app's pages read the whole disk, which is
// what the module is for: each one checks that it comes from one of them.
import { lstat, open, readdir, readFile, realpath, stat, statfs } from "node:fs/promises";
import { homedir } from "node:os";
import { isAbsolute, join, resolve } from "node:path";

import { app, ipcMain, shell } from "electron";

import { FILES_CHANNELS } from "../src/files/bridge.ts";
import type { Drive, FileEntry, Place, PlaceId } from "../src/files/types.ts";

/** The most a request reads of one file: the preview asks for far less. */
const MOST_BYTES = 64 * 1024 * 1024;

/** The usual folders, by their name for `app.getPath`. */
const PLACES: ReadonlyArray<readonly [PlaceId, Parameters<typeof app.getPath>[0]]> = [
  ["home", "home"],
  ["desktop", "desktop"],
  ["documents", "documents"],
  ["downloads", "downloads"],
  ["pictures", "pictures"],
  ["music", "music"],
  ["videos", "videos"],
];

/**
 * Node cannot read Windows' hidden attribute: there, the names Windows hides
 * count as hidden, besides those that start with a dot.
 */
const WINDOWS_HIDDEN =
  /^(?:\$|desktop\.ini$|thumbs\.db$|ntuser\.|appdata$|system volume information$|(?:pagefile|hiberfil|swapfile)\.sys$|dumpstack\.log)/i;

/** The links Windows keeps for old programs (in a home folder, at C:\), hidden and closed to browsing. */
const WINDOWS_OLD_LINKS = new Set([
  "application data",
  "cookies",
  "documents and settings",
  "local settings",
  "my documents",
  "my music",
  "my pictures",
  "my videos",
  "nethood",
  "printhood",
  "recent",
  "sendto",
  "start menu",
  "templates",
]);

function isHidden(name: string, link: boolean): boolean {
  if (name.startsWith(".")) return true;
  if (process.platform !== "win32") return false;
  return WINDOWS_HIDDEN.test(name) || (link && WINDOWS_OLD_LINKS.has(name.toLowerCase()));
}

/** A Node error as the page reads it. */
function describe(error: unknown, path: string): Error {
  const code = (error as { code?: unknown } | null)?.code;
  if (code === "ENOENT" || code === "ENOTDIR") return new Error(`missing: ${path}`);
  if (code === "EACCES" || code === "EPERM") return new Error(`denied: ${path}`);
  return new Error(`${error instanceof Error ? error.message : String(error)}: ${path}`);
}

// What the page sent, checked: a request with anything else is refused.
function readPath(value: unknown): string {
  if (typeof value !== "string" || value.includes("\0") || !isAbsolute(value)) {
    throw new Error("Refused: not an absolute path.");
  }
  return resolve(value);
}

function readFlag(value: unknown): boolean {
  if (typeof value !== "boolean") throw new Error("Refused: not a boolean.");
  return value;
}

function readByteCount(value: unknown): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) {
    throw new Error("Refused: not a number of bytes.");
  }
  return Math.min(value, MOST_BYTES);
}

/** The folder's items: folders and files, hidden ones only when asked. */
async function list(path: string, showHidden: boolean): Promise<Array<FileEntry>> {
  const items = await readdir(path, { withFileTypes: true }).catch((error: unknown) => {
    throw describe(error, path);
  });
  const entries = await Promise.all(
    items.map(async (item): Promise<FileEntry | undefined> => {
      const hidden = isHidden(item.name, item.isSymbolicLink());
      if (hidden && !showHidden) return undefined;
      const full = join(path, item.name);
      // A link counts as what it leads to; a broken one, as itself. An item
      // that vanished or cannot be read is left out, not an error for the
      // whole folder.
      const info = await stat(full)
        .catch(() => lstat(full))
        .catch(() => undefined);
      if (info === undefined) return undefined;
      const isFolder = info.isDirectory();
      return {
        name: item.name,
        path: full,
        isFolder,
        size: isFolder ? null : info.size,
        modified: Number.isFinite(info.mtimeMs) ? info.mtimeMs : null,
        hidden,
      };
    }),
  );
  return entries.filter((entry) => entry !== undefined);
}

/** The usual folders that exist on this computer. */
async function places(): Promise<Array<Place>> {
  const out: Array<Place> = [];
  for (const [id, name] of PLACES) {
    try {
      const path = app.getPath(name);
      if ((await stat(path)).isDirectory()) out.push({ id, path });
    } catch {
      // Not on this computer.
    }
  }
  return out;
}

/** Where drives are mounted: the letters on Windows, /Volumes on macOS, /proc/mounts on Linux. */
async function mountPoints(): Promise<Array<string>> {
  if (process.platform === "win32") {
    return Array.from({ length: 26 }, (_, index) => `${String.fromCharCode(65 + index)}:\\`);
  }
  if (process.platform === "darwin") {
    const volumes = await readdir("/Volumes").catch(() => []);
    return ["/", ...volumes.map((name) => join("/Volumes", name))];
  }
  const mounts = await readFile("/proc/mounts", "utf8").catch(() => "");
  return (
    mounts
      .split("\n")
      .map((line) => line.split(" "))
      // Disks, not the system's own file systems nor the snaps' images.
      .filter(
        ([device, , type]) => device?.startsWith("/dev/") && !device.startsWith("/dev/loop") && type !== "squashfs",
      )
      // /proc/mounts writes a space and other such characters in octal.
      .map(([, point]) =>
        (point ?? "").replace(/\\([0-7]{3})/g, (_, code: string) => String.fromCharCode(parseInt(code, 8))),
      )
      .filter((point) => point !== "")
  );
}

/** The drives and mounted volumes, with their size and free space. */
async function drives(): Promise<Array<Drive>> {
  const out: Array<Drive> = [];
  const seen = new Set<string>();
  for (const path of await mountPoints()) {
    try {
      // The same volume under two names (macOS's link to /) shows once.
      const real = await realpath(path);
      if (seen.has(real)) continue;
      const info = await statfs(path);
      const total = info.blocks * info.bsize;
      if (total === 0) continue;
      seen.add(real);
      const name = process.platform === "win32" ? path.slice(0, 2) : path;
      out.push({ name, path, total, free: info.bavail * info.bsize });
    } catch {
      // No such drive, or one without a disk (a card reader): left out.
    }
  }
  return out.sort((a, b) => a.path.localeCompare(b.path));
}

/** The first bytes of a file as text, or nothing when they look binary. */
async function readText(path: string, maxBytes: number): Promise<string | null> {
  const file = await open(path, "r").catch((error: unknown) => {
    throw describe(error, path);
  });
  try {
    const { buffer, bytesRead } = await file.read(Buffer.alloc(maxBytes), 0, maxBytes, 0);
    const bytes = buffer.subarray(0, bytesRead);
    return bytes.includes(0) ? null : new TextDecoder("utf-8").decode(bytes);
  } catch (error) {
    throw describe(error, path);
  } finally {
    await file.close();
  }
}

/** An image's bytes; none when the file is larger than `maxBytes`. */
async function readImage(path: string, maxBytes: number): Promise<Uint8Array | null> {
  try {
    return (await stat(path)).size > maxBytes ? null : await readFile(path);
  } catch (error) {
    throw describe(error, path);
  }
}

/** Opens a file with the app the system picks for it, or a folder in the system's file manager. */
async function openPath(path: string): Promise<void> {
  await stat(path).catch((error: unknown) => {
    throw describe(error, path);
  });
  const failure = await shell.openPath(path);
  if (failure !== "") throw new Error(`${failure}: ${path}`);
}

/** Answers the file browser's requests, from the app's pages only. */
export function handleFileRequests(isAppPage: (url: string | undefined) => boolean): void {
  const handle = (channel: string, answer: (args: Array<unknown>) => Promise<unknown>) => {
    ipcMain.handle(channel, async (event, ...args: Array<unknown>) => {
      if (!isAppPage(event.senderFrame?.url)) throw new Error("Refused: not a page of the app.");
      return answer(args);
    });
  };
  handle(FILES_CHANNELS.home, async () => homedir());
  handle(FILES_CHANNELS.places, places);
  handle(FILES_CHANNELS.drives, drives);
  handle(FILES_CHANNELS.list, async ([path, showHidden]) => list(readPath(path), readFlag(showHidden)));
  handle(FILES_CHANNELS.readText, async ([path, maxBytes]) => readText(readPath(path), readByteCount(maxBytes)));
  handle(FILES_CHANNELS.readImage, async ([path, maxBytes]) => readImage(readPath(path), readByteCount(maxBytes)));
  handle(FILES_CHANNELS.open, async ([path]) => openPath(readPath(path)));
}
