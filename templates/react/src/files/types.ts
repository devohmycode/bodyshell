// What the file browser works with, whatever reads the folders: the desktop
// shell (system paths) or the browser's File System Access API (a folder the
// user picked).

export type FileKind =
  | "folder"
  | "image"
  | "video"
  | "audio"
  | "archive"
  | "code"
  | "text"
  | "document"
  | "spreadsheet"
  | "presentation"
  | "pdf"
  | "program"
  | "other";

export interface FileEntry {
  readonly name: string;
  /** Full path, in the source's own notation: a system path, or "/picked/sub" for a folder picked in the browser. */
  readonly path: string;
  readonly isFolder: boolean;
  /** Bytes; null for a folder. */
  readonly size: number | null;
  /** Milliseconds since 1970, or null when unknown. */
  readonly modified: number | null;
  readonly hidden: boolean;
}

/** A usual folder of the left pane. `picked` is the folder chosen in the browser. */
export type PlaceId =
  | "home"
  | "desktop"
  | "documents"
  | "downloads"
  | "pictures"
  | "music"
  | "videos"
  | "picked";

export interface Place {
  readonly id: PlaceId;
  readonly path: string;
  /** Shown instead of the place's message (the picked folder's own name). */
  readonly name?: string;
}

export interface Drive {
  readonly name: string;
  readonly path: string;
  /** Bytes. */
  readonly total: number;
  readonly free: number;
}

export interface Crumb {
  readonly name: string;
  readonly path: string;
}

export type FileErrorCode = "missing" | "denied" | "unknown";

export class FileError extends Error {
  readonly code: FileErrorCode;

  constructor(code: FileErrorCode, message: string = code) {
    super(message);
    this.code = code;
  }
}

/** Reads folders and files. Every path a source returns can be given back to it. */
export interface FileSource {
  readonly kind: "system" | "browser";
  /** Where the browser opens; null until the user picks a folder (browser source). */
  start(): Promise<string | null>;
  places(): Promise<Array<Place>>;
  drives(): Promise<Array<Drive>>;
  list(path: string, showHidden: boolean): Promise<Array<FileEntry>>;
  parent(path: string): string | null;
  crumbs(path: string): Array<Crumb>;
  /** The first bytes of a file as text, or null when they look binary. */
  readText(path: string, maxBytes: number): Promise<string | null>;
  /** An image's bytes, or null when it is too large to preview. */
  readImage(path: string): Promise<Blob | null>;
  /** Opens a file with the app the system picks for it (or in a new tab, in the browser). */
  open(path: string): Promise<void>;
  /** Shows a folder in the system's file manager (desktop only). */
  readonly reveal?: (path: string) => Promise<void>;
  /** Asks the user for a folder (browser only); null when they cancel. */
  readonly pick?: () => Promise<string | null>;
}
