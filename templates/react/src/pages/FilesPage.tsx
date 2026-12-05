// File browser (the `files` module): places and drives on the left, the
// folder in the middle as a list or as tiles, and a preview of the chosen item
// on the right. The desktop shell reads the disk; a Chromium browser reads a
// folder the user picks.
import { cn } from "cn";
import {
  ArrowDownIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  ArrowUpIcon,
  ChevronRightIcon,
  CopyIcon,
  DownloadIcon,
  ExternalLinkIcon,
  EyeIcon,
  FilmIcon,
  FolderOpenIcon,
  FolderSearchIcon,
  HardDriveIcon,
  HouseIcon,
  ImageIcon,
  LayoutGridIcon,
  type LucideIcon,
  MonitorIcon,
  MusicIcon,
  PanelRightIcon,
  PencilIcon,
  RotateCwIcon,
  SearchIcon,
  TriangleAlertIcon,
  XIcon,
} from "lucide-react";
import {
  type KeyboardEvent as ReactKeyboardEvent,
  type RefObject,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { Button } from "../components/ui/button.tsx";
import { extensionOf, iconOf } from "../files/kinds.ts";
import { fileSource } from "../files/source.ts";
import type { FileSource, PlaceId } from "../files/types.ts";
import { type FileBrowserView, type FileRow, type SortColumn, useFileBrowser } from "../files/useFileBrowser.ts";
import { type Messages, useI18n } from "../i18n/index.ts";

const PLACE_ICONS: Readonly<Record<PlaceId, LucideIcon>> = {
  home: HouseIcon,
  desktop: MonitorIcon,
  documents: FolderOpenIcon,
  downloads: DownloadIcon,
  pictures: ImageIcon,
  music: MusicIcon,
  videos: FilmIcon,
  picked: FolderOpenIcon,
};

const COLUMNS: ReadonlyArray<SortColumn> = ["name", "modified", "kind", "size"];
const SIZE_UNITS = ["b", "kb", "mb", "gb", "tb"] as const;

/**
 * The list's columns. A narrow folder pane drops the Kind column, then the
 * Modified one (the pane is a size container).
 */
const ROW_GRID =
  "grid items-center gap-2.5 grid-cols-[minmax(0,1fr)_150px_120px_80px] @max-[35rem]:grid-cols-[minmax(0,1fr)_150px_80px] @max-[27rem]:grid-cols-[minmax(0,1fr)_80px]";
const KIND_CELL = "@max-[35rem]:hidden";
const MODIFIED_CELL = "@max-[27rem]:hidden";
const SECONDARY_CELL = "truncate text-[0.84rem] text-muted-foreground";

/** A pane beside the folder, which a narrow page leaves out. */
const SIDE_PANE = "flex min-h-0 flex-col overflow-auto rounded-xl border bg-card @max-[50rem]:hidden";
const PANE_LABEL = "mx-2.5 mb-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase";
const SIDE_ROW =
  "flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-start text-sm hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none aria-[current=location]:bg-primary/15";
const TOGGLE = "aria-pressed:bg-primary/15 aria-pressed:text-primary";

/** Sizes in the units of the language ("12.4 MB", "12,4 Mo"), dates short in the list and longer in the preview. */
function useFormats(t: Messages, language: string) {
  return useMemo(() => {
    const short = new Intl.DateTimeFormat(language, { dateStyle: "short", timeStyle: "short" });
    const long = new Intl.DateTimeFormat(language, { dateStyle: "medium", timeStyle: "short" });
    const size = (bytes: number | null): string => {
      if (bytes === null) return "";
      let value = bytes;
      let unit = 0;
      while (value >= 1024 && unit < SIZE_UNITS.length - 1) {
        value /= 1024;
        unit++;
      }
      const digits = unit > 0 && value < 10 ? 1 : 0;
      const number = new Intl.NumberFormat(language, { maximumFractionDigits: digits }).format(value);
      return t.files.size[SIZE_UNITS[unit] ?? "b"](number);
    };
    const date = (ms: number | null, isLong = false): string =>
      ms === null ? "" : (isLong ? long : short).format(ms);
    const kind = (row: FileRow): string => {
      const extension = extensionOf(row.name);
      return row.kind === "other" && extension !== ""
        ? t.files.fileOf(extension.toUpperCase())
        : t.files.kind[row.kind];
    };
    return { size, date, kind };
  }, [t, language]);
}

const rowId = (row: FileRow): string => `file-${encodeURIComponent(row.path)}`;

/** Whether a key went to a field, where it types rather than moves. */
const isTyping = (target: EventTarget | null): boolean =>
  target instanceof HTMLInputElement ||
  target instanceof HTMLTextAreaElement ||
  (target instanceof HTMLElement && target.isContentEditable);

export function FilesPage() {
  const { t } = useI18n();
  const [source] = useState(fileSource);
  return (
    <div className="@container flex h-full flex-col gap-3 px-5 pt-4 pb-2.5">
      <h1 className="sr-only">{t.pages.files}</h1>
      {source === null ? (
        // No way to read folders here.
        <Notice title={t.files.unsupported.title} body={t.files.unsupported.body} />
      ) : (
        <Browser source={source} />
      )}
    </div>
  );
}

function Notice({
  title,
  body,
  action,
}: {
  readonly title: string;
  readonly body: string;
  readonly action?: { readonly label: string; readonly run: () => void };
}) {
  return (
    <div className="m-auto flex max-w-md flex-col items-center gap-2 p-4 text-center text-sm text-muted-foreground">
      <FolderSearchIcon className="size-9" aria-hidden />
      <h2 className="mt-1 text-base font-semibold text-foreground">{title}</h2>
      <p className="mb-2 leading-relaxed">{body}</p>
      {action === undefined ? null : (
        <Button variant="outline" onClick={action.run}>
          {action.label}
        </Button>
      )}
    </div>
  );
}

function Browser({ source }: { readonly source: FileSource }) {
  const { t, language } = useI18n();
  const view = useFileBrowser(source, language);
  const { browser, state, rows } = view;
  const formats = useFormats(t, language);

  const [tiles, setTiles] = useState(false);
  const [showPreview, setShowPreview] = useState(true);
  const [editingPath, setEditingPath] = useState(false);
  const filterInput = useRef<HTMLInputElement>(null);

  const editPath = () => {
    if (source.kind === "system") setEditingPath(true);
  };

  /** Page shortcuts: Backspace or Alt+Left back, Alt+Right forward, Alt+Up up, F5 refresh, Ctrl+L path, Ctrl+F filter. */
  const onPageKey = useEffectEvent((event: KeyboardEvent) => {
    // Not while a dialog or menu of the app has the keyboard.
    if (event.defaultPrevented) return;
    if (event.target instanceof Element && event.target.closest('[role="dialog"], [role="menu"]')) return;
    const ctrl = event.ctrlKey || event.metaKey;
    const key = event.key.toLowerCase();
    let handled = true;
    if (event.key === "F5") void browser.refresh();
    else if (ctrl && key === "l") editPath();
    else if (ctrl && key === "f") filterInput.current?.focus();
    else if (isTyping(event.target)) handled = false;
    else if ((event.key === "Backspace" && !event.altKey) || (event.altKey && event.key === "ArrowLeft")) {
      void browser.goBack();
    } else if (event.altKey && event.key === "ArrowRight") void browser.goForward();
    else if (event.altKey && event.key === "ArrowUp") void browser.goUp();
    else handled = false;
    if (handled) event.preventDefault();
  });

  useEffect(() => {
    const listener = (event: KeyboardEvent) => onPageKey(event);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);

  const total = t.files.items(state.entries.length);
  const status = state.filter.trim() === "" ? total : t.files.filtered(rows.length, total);

  return (
    <>
      <Toolbar
        view={view}
        editingPath={editingPath}
        onEditPath={editPath}
        onEndEditPath={() => setEditingPath(false)}
        filterInput={filterInput}
        tiles={tiles}
        onTiles={() => setTiles(!tiles)}
        showPreview={showPreview}
        onShowPreview={() => setShowPreview(!showPreview)}
      />

      {/* What went wrong, until the next folder opens. */}
      {state.error === null ? null : (
        <div
          role="alert"
          className="flex items-center gap-2.5 rounded-lg border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm"
        >
          <TriangleAlertIcon className="size-4 shrink-0 text-destructive" aria-hidden />
          <span className="min-w-0 flex-1">
            {state.error.subject === ""
              ? t.files.error.failed
              : t.files.error[state.error.code](state.error.subject)}
          </span>
          <Button
            size="icon-xs"
            variant="ghost"
            aria-label={t.files.dismiss}
            title={t.files.dismiss}
            onClick={() => browser.dismissError()}
          >
            <XIcon />
          </Button>
        </div>
      )}

      <div
        className={cn(
          "grid min-h-0 flex-1 gap-3 @max-[50rem]:grid-cols-[minmax(0,1fr)]",
          showPreview ? "grid-cols-[190px_minmax(0,1fr)_250px]" : "grid-cols-[190px_minmax(0,1fr)]",
        )}
      >
        <SidePane view={view} formats={formats} />
        <FolderPane view={view} formats={formats} tiles={tiles} />
        {showPreview ? <PreviewPane view={view} formats={formats} /> : null}
      </div>

      <footer className="text-xs text-muted-foreground" aria-live="polite">
        {state.currentPath === null ? "" : status}
      </footer>
    </>
  );
}

type Formats = ReturnType<typeof useFormats>;

/** Back, forward, up, refresh, the path, the filter, the view. */
function Toolbar({
  view,
  editingPath,
  onEditPath,
  onEndEditPath,
  filterInput,
  tiles,
  onTiles,
  showPreview,
  onShowPreview,
}: {
  readonly view: FileBrowserView;
  readonly editingPath: boolean;
  readonly onEditPath: () => void;
  readonly onEndEditPath: () => void;
  readonly filterInput: RefObject<HTMLInputElement | null>;
  readonly tiles: boolean;
  readonly onTiles: () => void;
  readonly showPreview: boolean;
  readonly onShowPreview: () => void;
}) {
  const { t } = useI18n();
  const { browser, state, crumbs, canGoUp } = view;
  const crumbBar = useRef<HTMLElement>(null);

  // Keep the open folder, at the end of the path, in sight, whatever the bar's width.
  useLayoutEffect(() => {
    const bar = crumbBar.current;
    if (bar === null) return;
    const toEnd = () => {
      bar.scrollLeft = bar.scrollWidth;
    };
    toEnd();
    const observer = new ResizeObserver(toEnd);
    observer.observe(bar);
    return () => observer.disconnect();
  }, [crumbs, editingPath]);

  const navButton = (label: string, Icon: LucideIcon, disabled: boolean, run: () => void) => (
    <Button size="icon" variant="ghost" disabled={disabled} aria-label={label} title={label} onClick={run}>
      <Icon />
    </Button>
  );
  const toggle = (label: string, Icon: LucideIcon, pressed: boolean, run: () => void, className?: string) => (
    <Button
      size="icon"
      variant="ghost"
      className={cn(TOGGLE, className)}
      aria-pressed={pressed}
      aria-label={label}
      title={label}
      onClick={run}
    >
      <Icon />
    </Button>
  );

  return (
    <header className="flex items-center gap-2.5">
      <div className="flex gap-1">
        {navButton(t.files.back, ArrowLeftIcon, !state.canGoBack, () => void browser.goBack())}
        {navButton(t.files.forward, ArrowRightIcon, !state.canGoForward, () => void browser.goForward())}
        {navButton(t.files.up, ArrowUpIcon, !canGoUp, () => void browser.goUp())}
        {navButton(t.files.refresh, RotateCwIcon, state.currentPath === null, () => void browser.refresh())}
      </div>

      <div className="flex h-8 min-w-0 flex-1 items-center rounded-lg border border-input dark:bg-input/30">
        {editingPath ? (
          <PathInput
            initial={state.currentPath ?? ""}
            label={t.files.path}
            onDone={(path) => {
              onEndEditPath();
              if (path !== null && path.trim() !== "") void browser.go(path.trim());
            }}
          />
        ) : (
          <>
            <nav
              ref={crumbBar}
              aria-label={t.files.path}
              className="flex min-w-0 flex-1 items-center overflow-x-auto px-1 whitespace-nowrap [scrollbar-width:none]"
            >
              {crumbs.map((crumb, index) => (
                <span key={crumb.path} className="flex shrink-0 items-center">
                  {index > 0 ? (
                    <ChevronRightIcon className="size-3.5 text-muted-foreground" aria-hidden />
                  ) : null}
                  <button
                    type="button"
                    className="rounded-md px-1.5 py-0.5 text-sm hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none aria-[current=location]:font-semibold"
                    aria-current={index === crumbs.length - 1 ? "location" : undefined}
                    onClick={() => void browser.go(crumb.path)}
                  >
                    {crumb.name}
                  </button>
                </span>
              ))}
            </nav>
            {browser.source.kind === "system" ? (
              <Button
                size="icon-xs"
                variant="ghost"
                className="me-1"
                aria-label={t.files.editPath}
                title={t.files.editPath}
                onClick={onEditPath}
              >
                <PencilIcon />
              </Button>
            ) : null}
          </>
        )}
      </div>

      <label className="flex h-8 w-48 items-center @max-[50rem]:w-32 gap-2 rounded-lg border border-input px-2.5 text-muted-foreground focus-within:ring-3 focus-within:ring-ring/50 dark:bg-input/30">
        <SearchIcon className="size-3.5 shrink-0" aria-hidden />
        <input
          ref={filterInput}
          value={state.filter}
          onChange={(event) => browser.setFilter(event.target.value)}
          placeholder={t.files.filter}
          aria-label={t.files.filter}
          spellCheck={false}
          className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
        />
      </label>

      <div className="flex gap-1">
        {toggle(t.files.tiles, LayoutGridIcon, tiles, onTiles)}
        {toggle(t.files.hidden, EyeIcon, state.showHidden, () => browser.setShowHidden(!state.showHidden))}
        {/* A narrow page has no preview pane to show. */}
        {toggle(t.files.preview, PanelRightIcon, showPreview, onShowPreview, "@max-[50rem]:hidden")}
      </div>
    </header>
  );
}

/** The path typed in: Enter goes there, Escape or leaving the field gives up. */
function PathInput({
  initial,
  label,
  onDone,
}: {
  readonly initial: string;
  readonly label: string;
  readonly onDone: (path: string | null) => void;
}) {
  const [text, setText] = useState(initial);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => input.current?.select(), []);
  return (
    <input
      ref={input}
      value={text}
      onChange={(event) => setText(event.target.value)}
      onKeyDown={(event) => {
        if (event.key === "Enter") onDone(text);
        else if (event.key === "Escape") onDone(null);
        else return;
        event.preventDefault();
      }}
      onBlur={() => onDone(null)}
      aria-label={label}
      spellCheck={false}
      className="size-full rounded-lg bg-transparent px-2.5 text-sm outline-none"
    />
  );
}

/** The places and the drives. */
function SidePane({ view, formats }: { readonly view: FileBrowserView; readonly formats: Formats }) {
  const { t } = useI18n();
  const { browser, state } = view;
  return (
    <aside className={cn(SIDE_PANE, "px-2 py-3")}>
      <h2 className={PANE_LABEL}>{t.files.places}</h2>
      {state.places.map((place) => {
        const Icon = PLACE_ICONS[place.id];
        return (
          <button
            key={place.path}
            type="button"
            className={SIDE_ROW}
            title={place.path}
            aria-current={place.path === state.currentPath ? "location" : undefined}
            onClick={() => void browser.go(place.path)}
          >
            <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
            <span className="truncate">{place.name ?? t.files.place[place.id]}</span>
          </button>
        );
      })}
      {browser.source.pick === undefined ? null : (
        <button type="button" className={cn(SIDE_ROW, "text-primary")} onClick={() => void browser.pick()}>
          <FolderSearchIcon className="size-4 shrink-0" aria-hidden />
          <span className="truncate">
            {state.places.length > 0 ? t.files.pick.another : t.files.pick.action}
          </span>
        </button>
      )}

      {state.drives.length === 0 ? null : (
        <>
          <h2 className={cn(PANE_LABEL, "mt-4")}>{t.files.drives}</h2>
          {state.drives.map((drive) => {
            const used = drive.total > 0 ? Math.round((1 - drive.free / drive.total) * 100) : 0;
            return (
              <button
                key={drive.path}
                type="button"
                className={cn(SIDE_ROW, "items-start")}
                title={drive.path}
                aria-current={drive.path === state.currentPath ? "location" : undefined}
                onClick={() => void browser.go(drive.path)}
              >
                <HardDriveIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
                <span className="grid min-w-0 flex-1 gap-1">
                  <span className="truncate">{drive.name}</span>
                  <span className="h-1 overflow-hidden rounded-full bg-muted" aria-hidden>
                    <span className="block h-full bg-primary" style={{ width: `${used}%` }} />
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {t.files.driveFree(formats.size(drive.free), formats.size(drive.total))}
                  </span>
                </span>
              </button>
            );
          })}
        </>
      )}
    </aside>
  );
}

/** The folder: column headers and rows, or tiles. */
function FolderPane({
  view,
  formats,
  tiles,
}: {
  readonly view: FileBrowserView;
  readonly formats: Formats;
  readonly tiles: boolean;
}) {
  const { t } = useI18n();
  const { browser, state, rows, selected, folderName } = view;

  /** Arrow keys move the selection, Home and End go to the first and last item; Enter opens it. */
  const onListKey = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const index = rows.findIndex((row) => row.path === state.selectedPath);
    const steps: Readonly<Record<string, number>> = {
      ...(tiles ? { ArrowRight: 1, ArrowLeft: -1 } : {}),
      ArrowDown: 1,
      ArrowUp: -1,
      Home: -rows.length,
      End: rows.length,
    };
    const step = steps[event.key];
    if (step !== undefined && !event.altKey) {
      const next = rows[Math.min(rows.length - 1, Math.max(0, index + step))];
      if (next !== undefined) {
        browser.select(next.path);
        requestAnimationFrame(() => document.getElementById(rowId(next))?.scrollIntoView({ block: "nearest" }));
      }
      event.preventDefault();
    } else if (event.key === "Enter" && selected !== null) {
      void browser.open(selected);
      event.preventDefault();
    }
  };

  // Browser source, nothing picked yet.
  if (state.currentPath === null && browser.source.pick !== undefined) {
    return (
      <section className="flex min-h-0 rounded-xl border bg-card">
        <Notice
          title={t.files.pick.title}
          body={t.files.pick.body}
          action={{ label: t.files.pick.action, run: () => void browser.pick() }}
        />
      </section>
    );
  }

  return (
    <section
      aria-busy={state.loading}
      className="@container relative flex min-h-0 flex-col rounded-xl border bg-card py-2 ps-2"
    >
      {state.loading ? (
        <div className="absolute inset-x-0 top-0 h-0.5 animate-pulse rounded-full bg-primary" role="progressbar" />
      ) : null}

      {/* Column headers (list only): a click sorts, a second one reverses. */}
      {tiles ? null : (
        <div className={cn(ROW_GRID, "ps-2.5 pe-[1.125rem] pb-1")}>
          {COLUMNS.map((column) => {
            const sorted = state.sortColumn === column;
            const Arrow = state.sortDescending ? ArrowDownIcon : ArrowUpIcon;
            return (
              <button
                key={column}
                type="button"
                aria-sort={sorted ? (state.sortDescending ? "descending" : "ascending") : undefined}
                className={cn(
                  "inline-flex items-center gap-1 rounded-sm py-1 text-[0.78rem] text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                  column === "size" && "justify-end",
                  column === "kind" && KIND_CELL,
                  column === "modified" && MODIFIED_CELL,
                )}
                onClick={() => browser.sortBy(column)}
              >
                {t.files.columns[column]}
                {sorted ? <Arrow className="size-3" aria-hidden /> : null}
              </button>
            );
          })}
        </div>
      )}

      <div
        role="listbox"
        tabIndex={0}
        aria-label={folderName}
        aria-activedescendant={selected === null ? undefined : rowId(selected)}
        onKeyDown={onListKey}
        className={cn(
          "min-h-0 flex-1 overflow-auto pe-2 outline-none focus-visible:rounded-md focus-visible:shadow-[inset_0_0_0_2px_var(--ring)]",
          tiles && "grid grid-cols-[repeat(auto-fill,minmax(96px,1fr))] content-start gap-1.5",
        )}
      >
        {rows.map((row) => {
          const Icon = iconOf(row.kind);
          return (
            <div
              key={row.path}
              id={rowId(row)}
              role="option"
              aria-selected={row.path === state.selectedPath}
              title={tiles ? row.name : undefined}
              onClick={() => browser.select(row.path)}
              onDoubleClick={() => void browser.open(row)}
              className={cn(
                "cursor-default rounded-md text-sm select-none hover:bg-muted aria-selected:bg-primary/15",
                tiles ? "flex px-1.5 py-2.5" : cn(ROW_GRID, "px-2.5 py-1.5"),
                row.hidden && "opacity-55",
              )}
            >
              <span className={cn("flex min-w-0 items-center gap-2.5", tiles && "w-full flex-col gap-1.5")}>
                <Icon
                  className={cn(
                    "shrink-0",
                    tiles ? "size-8" : "size-4",
                    row.isFolder ? "text-primary" : "text-muted-foreground",
                  )}
                  aria-hidden
                />
                <span className={tiles ? "line-clamp-2 max-w-full text-center break-words" : "truncate"}>
                  {row.name}
                </span>
              </span>
              {tiles ? null : (
                <>
                  <span className={cn(SECONDARY_CELL, MODIFIED_CELL)}>{formats.date(row.modified)}</span>
                  <span className={cn(SECONDARY_CELL, KIND_CELL)}>{formats.kind(row)}</span>
                  <span className={cn(SECONDARY_CELL, "text-end")}>{formats.size(row.size)}</span>
                </>
              )}
            </div>
          );
        })}
      </div>

      {!state.loading && state.error === null && rows.length === 0 ? (
        <p className="absolute inset-0 m-auto h-fit text-center text-sm text-muted-foreground">
          {state.entries.length > 0 ? t.files.noMatch : t.files.empty}
        </p>
      ) : null}
    </section>
  );
}

/** The chosen item, or the folder when nothing is chosen: a picture or an icon, its facts, its first lines. */
function PreviewPane({ view, formats }: { readonly view: FileBrowserView; readonly formats: Formats }) {
  const { t } = useI18n();
  const { browser, state, selected, folderName } = view;
  const [copied, setCopied] = useState(false);
  const Icon = selected === null ? FolderOpenIcon : iconOf(selected.kind);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(timer);
  }, [copied]);

  const copyPath = async () => {
    const path = selected?.path ?? state.currentPath;
    if (path === null) return;
    await navigator.clipboard.writeText(path).catch(() => {});
    setCopied(true);
  };

  const fact = (label: string, value: string, wrap = false) => (
    <>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className={cn("mb-2 text-sm", wrap && "[overflow-wrap:anywhere]")}>{value}</dd>
    </>
  );

  return (
    <aside className={cn(SIDE_PANE, "gap-3 p-3.5")}>
      <div className="grid h-36 shrink-0 place-items-center text-primary">
        {state.previewImage === null ? (
          <Icon className="size-14" aria-hidden />
        ) : (
          <img src={state.previewImage} alt="" className="max-h-36 max-w-full rounded-md object-contain" />
        )}
      </div>
      <h2 className="text-base font-semibold [overflow-wrap:anywhere]">{selected?.name ?? folderName}</h2>
      <dl className="grid gap-0.5">
        {selected !== null ? (
          <>
            {fact(t.files.fact.kind, formats.kind(selected))}
            {selected.isFolder ? null : fact(t.files.fact.size, formats.size(selected.size))}
            {selected.modified === null ? null : fact(t.files.fact.modified, formats.date(selected.modified, true))}
          </>
        ) : state.currentPath !== null ? (
          <>
            {fact(t.files.fact.contents, t.files.items(state.entries.length))}
            {fact(t.files.fact.location, state.currentPath, true)}
          </>
        ) : null}
      </dl>
      {state.previewText === null ? null : (
        <pre className="max-h-50 shrink-0 overflow-hidden rounded-md bg-muted px-2.5 py-2 font-mono text-[0.74rem] break-words whitespace-pre-wrap">
          {state.previewText}
        </pre>
      )}
      <div className="grid gap-1.5">
        {selected === null ? null : <Button onClick={() => void browser.open(selected)}>{t.files.open}</Button>}
        {browser.source.kind === "system" && state.currentPath !== null ? (
          <Button variant="outline" onClick={() => void copyPath()}>
            <CopyIcon aria-hidden />
            {copied ? t.files.copied : t.files.copyPath}
          </Button>
        ) : null}
        {browser.source.reveal !== undefined && state.currentPath !== null ? (
          <Button variant="ghost" className="text-muted-foreground" onClick={() => void browser.reveal()}>
            <ExternalLinkIcon aria-hidden />
            {t.files.showInSystem}
          </Button>
        ) : null}
      </div>
    </aside>
  );
}
