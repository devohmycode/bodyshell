// The file browser in the desktop shell: the Rust commands of src-tauri/src/files.rs read the disk.

import { invoke } from '@tauri-apps/api/core'
import { systemCrumbs, systemParent } from './systemPaths'
import { FileError, type Drive, type FileEntry, type FileErrorCode, type FileSource, type Place } from './types'

/** Images larger than this are not previewed. */
const MAX_IMAGE_BYTES = 16 * 1024 * 1024

// The commands fail with "missing: …", "denied: …" or another message.
function asFileError(error: unknown): FileError {
  const text = String(error)
  const code = /^(missing|denied):/.exec(text)?.[1] as FileErrorCode | undefined
  return new FileError(code ?? 'unknown', text)
}

async function call<T>(command: string, args?: Record<string, unknown>): Promise<T> {
  try {
    return await invoke<T>(command, args)
  } catch (error) {
    throw asFileError(error)
  }
}

export const tauriSource: FileSource = {
  kind: 'system',
  start: () => call<string>('files_home'),
  places: () => call<Place[]>('files_places'),
  drives: () => call<Drive[]>('files_drives'),
  list: (path, showHidden) => call<FileEntry[]>('files_list', { path, showHidden }),
  parent: systemParent,
  crumbs: systemCrumbs,
  readText: (path, maxBytes) => call<string | null>('files_read_text', { path, maxBytes }),
  async readImage(path) {
    // Raw bytes, none when the image is larger than the limit.
    const bytes = await call<ArrayBuffer>('files_read_image', { path, maxBytes: MAX_IMAGE_BYTES })
    return bytes.byteLength ? new Blob([bytes]) : null
  },
  open: (path) => call<void>('files_open', { path }),
  reveal: (path) => call<void>('files_open', { path }),
}
