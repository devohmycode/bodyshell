// What the page and the Electron shell agree on for the file browser: the
// name of the bridge the preload script exposes, its IPC channels, and what
// crosses them. Pure: the page (electronSource.ts) and the shell
// (electron/files.ts, electron/preload.ts) both import it.
import type { Drive, FileEntry, Place } from "./types.ts";

/** The functions the preload script exposes as `window.bodyshellFiles`. */
export interface FilesBridge {
  readonly home: () => Promise<string>;
  readonly places: () => Promise<Array<Place>>;
  readonly drives: () => Promise<Array<Drive>>;
  readonly list: (path: string, showHidden: boolean) => Promise<Array<FileEntry>>;
  /** The first bytes of a file as text, or null when they look binary. */
  readonly readText: (path: string, maxBytes: number) => Promise<string | null>;
  /** An image's bytes, or null when the file is larger than `maxBytes`. */
  readonly readImage: (path: string, maxBytes: number) => Promise<Uint8Array | null>;
  /** Opens a file with the app the system picks for it, or a folder in the system's file manager. */
  readonly open: (path: string) => Promise<void>;
}

export const FILES_BRIDGE = "bodyshellFiles";

export const FILES_CHANNELS = {
  home: "bodyshell:files-home",
  places: "bodyshell:files-places",
  drives: "bodyshell:files-drives",
  list: "bodyshell:files-list",
  readText: "bodyshell:files-read-text",
  readImage: "bodyshell:files-read-image",
  open: "bodyshell:files-open",
} as const;
