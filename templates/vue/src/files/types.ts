// What the file browser works with, whatever reads the folders: the desktop shell (system paths) or the browser's
// File System Access API (a folder the user picked).

export type FileKind =
  | 'folder'
  | 'image'
  | 'video'
  | 'audio'
  | 'archive'
  | 'code'
  | 'text'
  | 'document'
  | 'spreadsheet'
  | 'presentation'
  | 'pdf'
  | 'program'
  | 'other'

export interface FileEntry {
  name: string
  /** Full path, in the source's own notation: a system path, or "/picked/sub" for a folder picked in the browser. */
  path: string
  isFolder: boolean
  /** Bytes; null for a folder. */
  size: number | null
  /** Milliseconds since 1970, or null when unknown. */
  modified: number | null
  hidden: boolean
}

/** A usual folder of the left pane. `picked` is the folder chosen in the browser. */
export type PlaceId = 'home' | 'desktop' | 'documents' | 'downloads' | 'pictures' | 'music' | 'videos' | 'picked'

export interface Place {
  id: PlaceId
  path: string
  /** Shown instead of the place's message (the picked folder's own name). */
  name?: string
}

export interface Drive {
  name: string
  path: string
  /** Bytes. */
  total: number
  free: number
}

export interface Crumb {
  name: string
  path: string
}

export type FileErrorCode = 'missing' | 'denied' | 'unknown'

export class FileError extends Error {
  readonly code: FileErrorCode

  constructor(code: FileErrorCode, message: string = code) {
    super(message)
    this.code = code
  }
}

/** Reads folders and files. Every path a source returns can be given back to it. */
export interface FileSource {
  kind: 'system' | 'browser'
  /** Where the browser opens; null until the user picks a folder (browser source). */
  start(): Promise<string | null>
  places(): Promise<Place[]>
  drives(): Promise<Drive[]>
  list(path: string, showHidden: boolean): Promise<FileEntry[]>
  parent(path: string): string | null
  crumbs(path: string): Crumb[]
  /** The first bytes of a file as text, or null when it looks binary. */
  readText(path: string, maxBytes: number): Promise<string | null>
  /** An image's bytes, or null when it is too large to preview. */
  readImage(path: string): Promise<Blob | null>
  /** Opens a file with the app the system picks for it (or in a new tab, in the browser). */
  open(path: string): Promise<void>
  /** Shows a folder in the system's file manager (desktop only). */
  reveal?: (path: string) => Promise<void>
  /** Asks the user for a folder (browser only); null when they cancel. */
  pick?: () => Promise<string | null>
}
