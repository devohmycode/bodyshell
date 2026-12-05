// The file browser's state: the open folder and its history, sorting, filter,
// selection and preview. `FileBrowser` holds it outside React, so that each
// action reads the state as it is, not as a render saw it; a page gets one
// with `useFileBrowser(source)`. The source reads the disk (desktop shell) or
// a picked folder (browser).
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";

import { isTextual, kindOf } from "./kinds.ts";
import {
  type Crumb,
  type Drive,
  type FileEntry,
  FileError,
  type FileErrorCode,
  type FileKind,
  type FileSource,
  type Place,
} from "./types.ts";

export type SortColumn = "name" | "modified" | "kind" | "size";

export interface FileRow extends FileEntry {
  readonly kind: FileKind;
}

export interface BrowserError {
  readonly code: FileErrorCode;
  /** The path or name the message is about. */
  readonly subject: string;
}

export interface FileBrowserState {
  readonly currentPath: string | null;
  readonly entries: ReadonlyArray<FileRow>;
  readonly places: ReadonlyArray<Place>;
  readonly drives: ReadonlyArray<Drive>;
  readonly loading: boolean;
  readonly error: BrowserError | null;
  readonly filter: string;
  readonly showHidden: boolean;
  readonly sortColumn: SortColumn;
  readonly sortDescending: boolean;
  readonly selectedPath: string | null;
  /** The first lines of the chosen file, when it is text. */
  readonly previewText: string | null;
  /** An object URL of the chosen image. */
  readonly previewImage: string | null;
  readonly canGoBack: boolean;
  readonly canGoForward: boolean;
}

/** How much of a text file the preview reads. */
const TEXT_PREVIEW_BYTES = 4096;

const codeOf = (error: unknown): FileErrorCode => (error instanceof FileError ? error.code : "unknown");

export class FileBrowser {
  readonly source: FileSource;
  #state: FileBrowserState = {
    currentPath: null,
    entries: [],
    places: [],
    drives: [],
    loading: false,
    error: null,
    filter: "",
    showHidden: false,
    sortColumn: "name",
    sortDescending: false,
    selectedPath: null,
    previewText: null,
    previewImage: null,
    canGoBack: false,
    canGoForward: false,
  };
  readonly #listeners = new Set<() => void>();
  readonly #back: Array<string> = [];
  readonly #forward: Array<string> = [];
  #listing = 0;
  #previewing = 0;

  constructor(source: FileSource) {
    this.source = source;
  }

  readonly subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  };

  readonly get = (): FileBrowserState => this.#state;

  #set(change: Partial<FileBrowserState>): void {
    this.#state = { ...this.#state, ...change };
    for (const listener of this.#listeners) listener();
  }

  #history(): Pick<FileBrowserState, "canGoBack" | "canGoForward"> {
    return { canGoBack: this.#back.length > 0, canGoForward: this.#forward.length > 0 };
  }

  /** Reads a folder and shows it; false when it could not be read, or another one was asked for meanwhile. */
  async #load(path: string): Promise<boolean> {
    const ticket = ++this.#listing;
    this.#set({ loading: true });
    try {
      const list = await this.source.list(path, this.#state.showHidden);
      if (ticket !== this.#listing) return false;
      this.#set({
        entries: list.map((entry) => ({ ...entry, kind: kindOf(entry) })),
        currentPath: path,
        error: null,
        loading: false,
      });
      return true;
    } catch (error) {
      if (ticket === this.#listing) this.#set({ error: { code: codeOf(error), subject: path }, loading: false });
      return false;
    }
  }

  /** The places, the drives, then the start folder. */
  async init(): Promise<void> {
    this.#set({
      places: await this.source.places().catch(() => []),
      drives: await this.source.drives().catch(() => []),
    });
    const start = await this.source.start().catch(() => null);
    if (start !== null && this.#state.currentPath === null) await this.go(start, false);
  }

  /** Opens a folder; `remember` puts the current one in the Back history. */
  async go(path: string, remember = true): Promise<void> {
    const from = this.#state.currentPath;
    if (!(await this.#load(path))) return;
    if (remember && from !== null && from !== path) {
      this.#back.push(from);
      this.#forward.length = 0;
    }
    this.select(null);
    this.#set(this.#history());
  }

  async goBack(): Promise<void> {
    const target = this.#back.pop();
    if (target === undefined) return;
    const from = this.#state.currentPath;
    if (from !== null) this.#forward.push(from);
    await this.go(target, false);
  }

  async goForward(): Promise<void> {
    const target = this.#forward.pop();
    if (target === undefined) return;
    const from = this.#state.currentPath;
    if (from !== null) this.#back.push(from);
    await this.go(target, false);
  }

  async goUp(): Promise<void> {
    const parent = this.parent();
    if (parent !== null) await this.go(parent);
  }

  parent(): string | null {
    const path = this.#state.currentPath;
    return path === null ? null : this.source.parent(path);
  }

  async refresh(): Promise<void> {
    const path = this.#state.currentPath;
    if (path !== null) await this.#load(path);
    this.#set({
      places: await this.source.places().catch(() => this.#state.places),
      drives: await this.source.drives().catch(() => []),
    });
  }

  setFilter(filter: string): void {
    this.#set({ filter });
  }

  setShowHidden(showHidden: boolean): void {
    this.#set({ showHidden });
    void this.refresh();
  }

  /** A click on a column: sorts by it, a second one reverses the order. */
  sortBy(column: SortColumn): void {
    const { sortColumn, sortDescending } = this.#state;
    this.#set(
      sortColumn === column
        ? { sortDescending: !sortDescending }
        : { sortColumn: column, sortDescending: false },
    );
  }

  dismissError(): void {
    this.#set({ error: null });
  }

  /** Chooses an item (null: none), and previews it: its picture, or its first lines. */
  select(path: string | null): void {
    if (path === this.#state.selectedPath) return;
    const ticket = ++this.#previewing;
    this.#clearPreview();
    this.#set({ selectedPath: path, previewText: null, previewImage: null });
    const row = this.#state.entries.find((entry) => entry.path === path);
    if (row === undefined || row.isFolder) return;
    void (async () => {
      try {
        if (row.kind === "image") {
          const blob = await this.source.readImage(row.path);
          if (blob !== null && ticket === this.#previewing) this.#set({ previewImage: URL.createObjectURL(blob) });
        } else if (isTextual(row.kind)) {
          const text = await this.source.readText(row.path, TEXT_PREVIEW_BYTES);
          if (ticket === this.#previewing) this.#set({ previewText: text });
        }
      } catch {
        // No preview: the facts still show.
      }
    })();
  }

  /** A folder opens in place; a file opens with its app. */
  async open(row: FileRow): Promise<void> {
    if (row.isFolder) {
      await this.go(row.path);
      return;
    }
    try {
      await this.source.open(row.path);
    } catch (error) {
      this.#set({ error: { code: codeOf(error), subject: row.name } });
    }
  }

  /** Shows the open folder in the system's file manager. */
  async reveal(): Promise<void> {
    const path = this.#state.currentPath;
    if (this.source.reveal !== undefined && path !== null) await this.source.reveal(path).catch(() => {});
  }

  /** Browser source: asks for a folder and opens it. */
  async pick(): Promise<void> {
    try {
      const path = await this.source.pick?.();
      if (path === undefined || path === null) return;
      this.#back.length = 0;
      this.#forward.length = 0;
      await this.go(path, false);
      this.#set({ places: await this.source.places() });
    } catch (error) {
      this.#set({ error: { code: codeOf(error), subject: "" } });
    }
  }

  #clearPreview(): void {
    if (this.#state.previewImage !== null) URL.revokeObjectURL(this.#state.previewImage);
  }

  /** Lets go of the preview's picture; the browser stays usable. */
  dispose(): void {
    this.#clearPreview();
    this.#set({ previewImage: null });
  }
}

/** The items as shown: filtered, folders first, then sorted by the chosen column. */
export function visibleRows(
  state: Pick<FileBrowserState, "entries" | "filter" | "sortColumn" | "sortDescending">,
  language: string,
): Array<FileRow> {
  const collator = new Intl.Collator(language, { numeric: true, sensitivity: "base" });
  const needle = state.filter.trim().toLocaleLowerCase(language);
  const list = needle
    ? state.entries.filter((entry) => entry.name.toLocaleLowerCase(language).includes(needle))
    : [...state.entries];
  const compare = (a: FileRow, b: FileRow): number => {
    switch (state.sortColumn) {
      case "modified":
        return (a.modified ?? 0) - (b.modified ?? 0);
      case "kind":
        return collator.compare(a.kind, b.kind) || collator.compare(a.name, b.name);
      case "size":
        return (a.size ?? -1) - (b.size ?? -1);
      case "name":
        return collator.compare(a.name, b.name);
    }
  };
  const direction = state.sortDescending ? -1 : 1;
  return list.sort((a, b) => Number(b.isFolder) - Number(a.isFolder) || compare(a, b) * direction);
}

export interface FileBrowserView {
  readonly browser: FileBrowser;
  readonly state: FileBrowserState;
  readonly rows: ReadonlyArray<FileRow>;
  readonly crumbs: ReadonlyArray<Crumb>;
  readonly selected: FileRow | null;
  readonly folderName: string;
  readonly canGoUp: boolean;
}

/** A browser of the source's folders, which opens its start folder once mounted. */
export function useFileBrowser(source: FileSource, language: string): FileBrowserView {
  const [browser] = useState(() => new FileBrowser(source));
  const state = useSyncExternalStore(browser.subscribe, browser.get);

  useEffect(() => {
    void browser.init();
    return () => browser.dispose();
  }, [browser]);

  const { entries, filter, sortColumn, sortDescending } = state;
  const rows = useMemo(
    () => visibleRows({ entries, filter, sortColumn, sortDescending }, language),
    [entries, filter, sortColumn, sortDescending, language],
  );
  const crumbs = useMemo(
    () => (state.currentPath === null ? [] : source.crumbs(state.currentPath)),
    [source, state.currentPath],
  );
  return {
    browser,
    state,
    rows,
    crumbs,
    selected: entries.find((entry) => entry.path === state.selectedPath) ?? null,
    folderName: crumbs.at(-1)?.name ?? "",
    canGoUp: browser.parent() !== null,
  };
}
