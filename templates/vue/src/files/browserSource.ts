// The file browser in a plain browser: the File System Access API (Chromium browsers) reads a folder the user picks,
// and everything under it. Paths are "/<picked folder>/<sub folder>/…"; nothing above the picked folder is reachable.

import { FileError, type Crumb, type FileEntry, type FileSource } from './types'

// Parts of the API that TypeScript's DOM library leaves out.
interface PickerWindow {
  showDirectoryPicker?: (options?: { mode?: 'read' | 'readwrite' }) => Promise<FileSystemDirectoryHandle>
}
type IterableDirectory = FileSystemDirectoryHandle & { values(): AsyncIterable<FileSystemHandle> }

/** Images larger than this are not previewed. */
const MAX_IMAGE_BYTES = 16 * 1024 * 1024

let root: FileSystemDirectoryHandle | null = null
const folders = new Map<string, FileSystemDirectoryHandle>()
const files = new Map<string, FileSystemFileHandle>()

function rootPath(): string {
  return root ? `/${root.name}` : '/'
}

function folder(path: string): FileSystemDirectoryHandle {
  const handle = folders.get(path)
  if (!handle) throw new FileError('missing')
  return handle
}

async function file(path: string): Promise<File> {
  const handle = files.get(path)
  if (!handle) throw new FileError('missing')
  return handle.getFile()
}

function asFileError(error: unknown): FileError {
  if (error instanceof FileError) return error
  const name = error instanceof DOMException ? error.name : ''
  if (name === 'NotFoundError') return new FileError('missing')
  if (name === 'NotAllowedError' || name === 'SecurityError') return new FileError('denied')
  return new FileError('unknown', String(error))
}

export const browserSource: FileSource & { available: boolean } = {
  kind: 'browser',
  available: typeof (window as PickerWindow).showDirectoryPicker === 'function',

  async start() {
    return root ? rootPath() : null
  },

  async pick() {
    try {
      const picked = await (window as PickerWindow).showDirectoryPicker!({ mode: 'read' })
      root = picked
      folders.clear()
      files.clear()
      folders.set(rootPath(), picked)
      return rootPath()
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return null
      throw asFileError(error)
    }
  },

  async places() {
    return root ? [{ id: 'picked', path: rootPath(), name: root.name }] : []
  },

  async drives() {
    return []
  },

  async list(path, showHidden) {
    try {
      const out: FileEntry[] = []
      for await (const handle of (folder(path) as IterableDirectory).values()) {
        const hidden = handle.name.startsWith('.')
        if (hidden && !showHidden) continue
        const childPath = `${path}/${handle.name}`
        if (handle.kind === 'directory') {
          folders.set(childPath, handle as FileSystemDirectoryHandle)
          out.push({ name: handle.name, path: childPath, isFolder: true, size: null, modified: null, hidden })
        } else {
          files.set(childPath, handle as FileSystemFileHandle)
          const info = await (handle as FileSystemFileHandle).getFile()
          out.push({
            name: handle.name,
            path: childPath,
            isFolder: false,
            size: info.size,
            modified: info.lastModified,
            hidden,
          })
        }
      }
      return out
    } catch (error) {
      throw asFileError(error)
    }
  },

  parent(path) {
    if (path === rootPath()) return null
    return path.slice(0, path.lastIndexOf('/'))
  },

  crumbs(path) {
    const parts = path.split('/').filter(Boolean)
    return parts.map((name, index): Crumb => ({ name, path: `/${parts.slice(0, index + 1).join('/')}` }))
  },

  async readText(path, maxBytes) {
    const bytes = new Uint8Array(await (await file(path)).slice(0, maxBytes).arrayBuffer())
    if (bytes.includes(0)) return null
    return new TextDecoder('utf-8', { fatal: false }).decode(bytes)
  },

  async readImage(path) {
    const info = await file(path)
    return info.size <= MAX_IMAGE_BYTES ? info : null
  },

  async open(path) {
    const url = URL.createObjectURL(await file(path))
    window.open(url, '_blank', 'noopener')
    setTimeout(() => URL.revokeObjectURL(url), 60_000)
  },
}
