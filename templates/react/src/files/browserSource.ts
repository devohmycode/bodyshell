// The file browser in a plain browser: the File System Access API (Chromium
// browsers) reads a folder the user picks, and everything under it. Paths are
// "/<picked folder>/<sub folder>/…"; nothing above the picked folder is
// reachable.
import { type Crumb, type FileEntry, FileError, type FileSource } from "./types.ts";

// Parts of the API that TypeScript's DOM library leaves out.
interface PickerWindow {
  showDirectoryPicker?: (options?: { mode?: "read" | "readwrite" }) => Promise<FileSystemDirectoryHandle>;
}
type IterableDirectory = FileSystemDirectoryHandle & { values(): AsyncIterable<FileSystemHandle> };

/** Images larger than this are not previewed. */
const MAX_IMAGE_BYTES = 16 * 1024 * 1024;

const picker = (): PickerWindow["showDirectoryPicker"] =>
  typeof window === "undefined" ? undefined : (window as PickerWindow).showDirectoryPicker;

let root: FileSystemDirectoryHandle | null = null;
const folders = new Map<string, FileSystemDirectoryHandle>();
const files = new Map<string, FileSystemFileHandle>();

const rootPath = (): string => (root === null ? "/" : `/${root.name}`);

function folder(path: string): IterableDirectory {
  const handle = folders.get(path);
  if (handle === undefined) throw new FileError("missing");
  return handle as IterableDirectory;
}

async function file(path: string): Promise<File> {
  const handle = files.get(path);
  if (handle === undefined) throw new FileError("missing");
  return handle.getFile();
}

function asFileError(error: unknown): FileError {
  if (error instanceof FileError) return error;
  const name = error instanceof DOMException ? error.name : "";
  if (name === "NotFoundError") return new FileError("missing");
  if (name === "NotAllowedError" || name === "SecurityError") return new FileError("denied");
  return new FileError("unknown", String(error));
}

export const browserSource: FileSource & { readonly available: boolean } = {
  kind: "browser",
  available: typeof picker() === "function",

  async start() {
    return root === null ? null : rootPath();
  },

  async pick() {
    try {
      const picked = await picker()!({ mode: "read" });
      root = picked;
      folders.clear();
      files.clear();
      folders.set(rootPath(), picked);
      return rootPath();
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return null;
      throw asFileError(error);
    }
  },

  async places() {
    return root === null ? [] : [{ id: "picked", path: rootPath(), name: root.name }];
  },

  async drives() {
    return [];
  },

  async list(path, showHidden) {
    try {
      const out: Array<FileEntry> = [];
      for await (const handle of folder(path).values()) {
        const hidden = handle.name.startsWith(".");
        if (hidden && !showHidden) continue;
        const childPath = `${path}/${handle.name}`;
        if (handle.kind === "directory") {
          folders.set(childPath, handle as FileSystemDirectoryHandle);
          out.push({ name: handle.name, path: childPath, isFolder: true, size: null, modified: null, hidden });
        } else {
          files.set(childPath, handle as FileSystemFileHandle);
          const info = await (handle as FileSystemFileHandle).getFile();
          out.push({
            name: handle.name,
            path: childPath,
            isFolder: false,
            size: info.size,
            modified: info.lastModified,
            hidden,
          });
        }
      }
      return out;
    } catch (error) {
      throw asFileError(error);
    }
  },

  parent(path) {
    return path === rootPath() ? null : path.slice(0, path.lastIndexOf("/"));
  },

  crumbs(path) {
    const parts = path.split("/").filter(Boolean);
    return parts.map((name, index): Crumb => ({ name, path: `/${parts.slice(0, index + 1).join("/")}` }));
  },

  async readText(path, maxBytes) {
    const bytes = new Uint8Array(await (await file(path)).slice(0, maxBytes).arrayBuffer());
    return bytes.includes(0) ? null : new TextDecoder("utf-8", { fatal: false }).decode(bytes);
  },

  async readImage(path) {
    const info = await file(path);
    return info.size <= MAX_IMAGE_BYTES ? info : null;
  },

  async open(path) {
    const url = URL.createObjectURL(await file(path));
    window.open(url, "_blank", "noopener");
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  },
};
