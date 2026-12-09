// The file browser's state: the open folder and its history, sorting, filter, selection and preview. A page builds
// one with `useFileBrowser(source)`; the source reads the disk (desktop shell) or a picked folder (browser).

import { computed, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { isTextual, kindOf } from './kinds'
import {
  FileError,
  type Drive,
  type FileEntry,
  type FileErrorCode,
  type FileKind,
  type FileSource,
  type Place,
} from './types'

export type SortColumn = 'name' | 'modified' | 'kind' | 'size'

export interface FileRow extends FileEntry {
  kind: FileKind
}

export interface BrowserError {
  code: FileErrorCode
  /** The path or name the message is about. */
  subject: string
}

/** How much of a text file the preview reads. */
const TEXT_PREVIEW_BYTES = 4096

export function useFileBrowser(source: FileSource) {
  const { locale } = useI18n()

  const currentPath = ref<string | null>(null)
  const entries = shallowRef<FileRow[]>([])
  const places = shallowRef<Place[]>([])
  const drives = shallowRef<Drive[]>([])
  const loading = ref(false)
  const error = ref<BrowserError | null>(null)
  const filter = ref('')
  const showHidden = ref(false)
  const sortColumn = ref<SortColumn>('name')
  const sortDescending = ref(false)
  const selectedPath = ref<string | null>(null)
  const previewText = ref<string | null>(null)
  const previewImage = ref<string | null>(null)

  const back: string[] = []
  const forward: string[] = []
  const canGoBack = ref(false)
  const canGoForward = ref(false)
  let listing = 0
  let previewing = 0

  const collator = computed(() => new Intl.Collator(locale.value, { numeric: true, sensitivity: 'base' }))

  const rows = computed<FileRow[]>(() => {
    const needle = filter.value.trim().toLocaleLowerCase(locale.value)
    const list = needle
      ? entries.value.filter((e) => e.name.toLocaleLowerCase(locale.value).includes(needle))
      : [...entries.value]
    const compare = (a: FileRow, b: FileRow): number => {
      switch (sortColumn.value) {
        case 'modified':
          return (a.modified ?? 0) - (b.modified ?? 0)
        case 'kind':
          return collator.value.compare(a.kind, b.kind) || collator.value.compare(a.name, b.name)
        case 'size':
          return (a.size ?? -1) - (b.size ?? -1)
        default:
          return collator.value.compare(a.name, b.name)
      }
    }
    const direction = sortDescending.value ? -1 : 1
    // Folders first, whatever the order.
    return list.sort((a, b) => Number(b.isFolder) - Number(a.isFolder) || compare(a, b) * direction)
  })

  const selected = computed(() => entries.value.find((e) => e.path === selectedPath.value) ?? null)
  const crumbs = computed(() => (currentPath.value ? source.crumbs(currentPath.value) : []))
  const canGoUp = computed(() => currentPath.value !== null && source.parent(currentPath.value) !== null)
  const folderName = computed(() => crumbs.value.at(-1)?.name ?? '')

  async function load(path: string): Promise<boolean> {
    const ticket = ++listing
    loading.value = true
    try {
      const list = await source.list(path, showHidden.value)
      if (ticket !== listing) return false
      entries.value = list.map((entry) => ({ ...entry, kind: kindOf(entry) }))
      currentPath.value = path
      error.value = null
      return true
    } catch (caught) {
      if (ticket === listing) {
        const code = caught instanceof FileError ? caught.code : 'unknown'
        error.value = { code, subject: path }
      }
      return false
    } finally {
      if (ticket === listing) loading.value = false
    }
  }

  /** Opens a folder; `remember` puts the current one in the Back history. */
  async function go(path: string, remember = true) {
    const from = currentPath.value
    if (!(await load(path))) return
    selectedPath.value = null
    if (remember && from !== null && from !== path) {
      back.push(from)
      forward.length = 0
    }
    canGoBack.value = back.length > 0
    canGoForward.value = forward.length > 0
  }

  async function goBack() {
    const target = back.pop()
    if (target === undefined) return
    if (currentPath.value !== null) forward.push(currentPath.value)
    await go(target, false)
  }

  async function goForward() {
    const target = forward.pop()
    if (target === undefined) return
    if (currentPath.value !== null) back.push(currentPath.value)
    await go(target, false)
  }

  async function goUp() {
    const parent = currentPath.value === null ? null : source.parent(currentPath.value)
    if (parent !== null) await go(parent)
  }

  async function refresh() {
    if (currentPath.value !== null) await load(currentPath.value)
    places.value = await source.places()
    drives.value = await source.drives().catch(() => [])
  }

  function sortBy(column: SortColumn) {
    if (sortColumn.value === column) sortDescending.value = !sortDescending.value
    else {
      sortColumn.value = column
      sortDescending.value = false
    }
  }

  /** A folder opens in place; a file opens with its app. */
  async function open(row: FileRow) {
    if (row.isFolder) {
      await go(row.path)
      return
    }
    try {
      await source.open(row.path)
    } catch {
      error.value = { code: 'unknown', subject: row.name }
    }
  }

  async function reveal() {
    if (source.reveal && currentPath.value !== null) await source.reveal(currentPath.value).catch(() => {})
  }

  /** Browser source: asks for a folder and opens it. */
  async function pick() {
    try {
      const path = await source.pick?.()
      if (!path) return
      back.length = 0
      forward.length = 0
      await go(path, false)
      places.value = await source.places()
    } catch (caught) {
      error.value = { code: caught instanceof FileError ? caught.code : 'unknown', subject: '' }
    }
  }

  function clearPreview() {
    if (previewImage.value) URL.revokeObjectURL(previewImage.value)
    previewImage.value = null
    previewText.value = null
  }

  // The preview of the chosen file: its picture, or its first lines.
  watch(selected, async (row) => {
    const ticket = ++previewing
    clearPreview()
    if (!row || row.isFolder) return
    try {
      if (row.kind === 'image') {
        const blob = await source.readImage(row.path)
        if (blob && ticket === previewing) previewImage.value = URL.createObjectURL(blob)
      } else if (isTextual(row.kind)) {
        const text = await source.readText(row.path, TEXT_PREVIEW_BYTES)
        if (ticket === previewing) previewText.value = text
      }
    } catch {
      // No preview: the facts still show.
    }
  })

  watch(showHidden, () => void refresh())

  onBeforeUnmount(clearPreview)

  async function init() {
    places.value = await source.places().catch(() => [])
    drives.value = await source.drives().catch(() => [])
    const start = await source.start().catch(() => null)
    if (start !== null) await go(start, false)
  }

  return {
    source,
    currentPath,
    crumbs,
    folderName,
    rows,
    entries,
    places,
    drives,
    loading,
    error,
    filter,
    showHidden,
    sortColumn,
    sortDescending,
    selectedPath,
    selected,
    previewText,
    previewImage,
    canGoBack,
    canGoForward,
    canGoUp,
    init,
    go,
    goBack,
    goForward,
    goUp,
    refresh,
    sortBy,
    open,
    reveal,
    pick,
  }
}

export type FileBrowser = ReturnType<typeof useFileBrowser>
