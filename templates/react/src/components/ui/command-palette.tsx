// A command palette in a dialog: a search box over commands in groups, each
// with an icon and its shortcut keys. Typing ranks the commands: the whole
// label first, then its beginning, its words, the hidden keywords, and last
// words with a small typing mistake, never minding case or accents. With
// nothing typed, favourites and recent commands come first. Filters can narrow
// the list. The arrow keys move through it, Enter runs a command, and running
// one closes the palette. Shortcuts show as the system shows them, ⌘ on a
// Mac, and keys typed while an input method composes are left to it. After
// the CommandPalette of the Bodyshell Vue template, on Base UI.
import { Dialog } from "@base-ui/react/dialog";
import { cn } from "cn";
import { SearchIcon, StarIcon } from "lucide-react";
import { type KeyboardEvent, type ReactNode, useEffect, useId, useMemo, useRef, useState } from "react";

import { Kbd } from "./kbd.tsx";
import {
  foldText,
  formatShortcut,
  isComposing,
  searchCommands,
  type ShortcutNames,
  type ShortcutPlatform,
} from "./lib/commands.ts";

export interface CommandEntry {
  readonly id: string;
  readonly label: string;
  readonly icon?: ReactNode;
  /** The keys of the command's shortcut, shown at the end of its row. */
  readonly shortcut?: ReadonlyArray<string>;
  /** Other words the search finds the command by. */
  readonly keywords?: string;
  readonly disabled?: boolean;
}

export interface CommandGroup {
  readonly label?: string;
  readonly items: ReadonlyArray<CommandEntry>;
}

/** A button above the list that narrows it, such as a scope of the app. */
export interface CommandFilter {
  readonly id: string;
  readonly label: string;
}

export interface CommandPaletteLabels {
  /** Names the palette for a screen reader. */
  readonly title: string;
  readonly placeholder: string;
  /** Shown when no command matches what was typed. */
  readonly empty: string;
  /** The heading of the favourite commands. */
  readonly favourites?: string;
  /** Read after a favourite command's name. */
  readonly favourite?: string;
  /** The heading of the commands run lately. */
  readonly recent?: string;
  /** Names the row of filters. */
  readonly filters?: string;
  readonly addFavourite?: (label: string) => string;
  readonly removeFavourite?: (label: string) => string;
  readonly clearHistory?: string;
  /** The names of keys in shortcuts, on systems other than Apple's. */
  readonly keys?: ShortcutNames;
}

interface Section {
  readonly key: string;
  readonly label?: string;
  readonly items: ReadonlyArray<CommandEntry>;
}

const action =
  "rounded-md px-2 py-1 text-xs text-muted-foreground outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50";

function CommandPalette({
  groups,
  open,
  onOpenChange,
  onSelect,
  labels,
  favourites = [],
  recent = [],
  onToggleFavourite,
  onClearHistory,
  filters = [],
  filter,
  onFilterChange,
  platform,
}: {
  readonly groups: ReadonlyArray<CommandGroup>;
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  /** A command was run; the palette is closed by then. */
  readonly onSelect: (id: string) => void;
  readonly labels: CommandPaletteLabels;
  /** The IDs of the favourite commands, in their order. Unknown IDs are left out. */
  readonly favourites?: ReadonlyArray<string>;
  /** The IDs of the commands run lately, newest first. Unknown IDs are left out. */
  readonly recent?: ReadonlyArray<string>;
  readonly onToggleFavourite?: (id: string) => void;
  readonly onClearHistory?: () => void;
  readonly filters?: ReadonlyArray<CommandFilter>;
  /** The ID of the chosen filter. */
  readonly filter?: string;
  readonly onFilterChange?: (id: string) => void;
  /** Shows shortcuts as Apple systems do, or as others do. Found from the browser by default. */
  readonly platform?: ShortcutPlatform;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [activeId, setActiveId] = useState<string>();
  const starred = useMemo(() => new Set(favourites), [favourites]);
  const entries = useMemo(
    () => new Map(groups.flatMap((group) => group.items.map((item) => [item.id, item] as const))),
    [groups],
  );

  // With a search, one list from the best match down. Without, the favourites, the recent commands, then the
  // groups with what is left.
  const shown = useMemo((): Section[] => {

    if (foldText(query) !== "") {
      const found = searchCommands([...entries.values()], query);
      return found.length === 0 ? [] : [{ key: "results", items: found }];
    }
    const pick = (ids: ReadonlyArray<string>) =>
      ids.flatMap((item) => {
        const entry = entries.get(item);
        return entry === undefined ? [] : [entry];
      });
    const first = labels.favourites === undefined ? [] : pick(favourites);
    const taken = new Set(first.map((item) => item.id));
    const latest = labels.recent === undefined ? [] : pick(recent.filter((item) => !taken.has(item)));
    for (const item of latest) taken.add(item.id);
    const rest = groups.map((group, number) => ({
      key: `group-${number}`,
      ...(group.label === undefined ? {} : { label: group.label }),
      items: group.items.filter((item) => !taken.has(item.id)),
    }));
    const named = (key: string, label: string | undefined, items: ReadonlyArray<CommandEntry>): Section => ({
      key,
      ...(label === undefined ? {} : { label }),
      items,
    });
    return [named("favourites", labels.favourites, first), named("recent", labels.recent, latest), ...rest].filter(
      (section) => section.items.length > 0,
    );
  }, [groups, entries, query, favourites, recent, labels.favourites, labels.recent]);

  const { flat, offsets } = useMemo(() => {
    const flat: CommandEntry[] = [];
    const offsets = shown.map((section) => {
      const start = flat.length;
      for (const item of section.items) flat.push(item);
      return start;
    });
    return { flat, offsets };
  }, [shown]);
  const usable = (index: number) => flat[index] !== undefined && flat[index]?.disabled !== true;
  const chosen = flat.findIndex((item) => item.id === activeId);
  const current = usable(chosen) ? chosen : flat.findIndex((item) => item.disabled !== true);
  const activeItem = flat[current];
  const optionId = (index: number) => `${id}-option-${index}`;

  useEffect(() => {
    if (!open) {
      setQuery("");
      setActiveId(undefined);
    }
  }, [open]);

  useEffect(() => {
    if (current >= 0) document.getElementById(optionId(current))?.scrollIntoView({ block: "nearest" });
  });

  /** The next command that can run, `delta` steps away, round the list. */
  const step = (from: number, delta: number) => {
    for (let count = 1; count <= flat.length; count++) {
      const index = (((from + delta * count) % flat.length) + flat.length) % flat.length;
      if (usable(index)) return index;
    }
    return from;
  };

  const run = (item: CommandEntry) => {
    if (item.disabled === true) return;
    onOpenChange(false);
    onSelect(item.id);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    // While an input method composes, Enter and the arrows are its own.
    if (isComposing(event.nativeEvent)) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (flat.length > 0) setActiveId(flat[step(current, event.key === "ArrowDown" ? 1 : -1)]?.id);
    } else if (event.key === "Enter") {
      if (activeItem !== undefined) {
        event.preventDefault();
        run(activeItem);
      }
    }
  };

  const { addFavourite, removeFavourite, clearHistory } = labels;
  const canStar = onToggleFavourite !== undefined && addFavourite !== undefined && removeFavourite !== undefined;
  const canClear = onClearHistory !== undefined && clearHistory !== undefined && labels.recent !== undefined;
  const filtering = onFilterChange !== undefined && labels.filters !== undefined && filters.length > 1;

  return (
    <Dialog.Root open={open} onOpenChange={(next) => onOpenChange(next)}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 isolate z-50 bg-black/10 duration-100 supports-backdrop-filter:backdrop-blur-xs data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0" />
        <Dialog.Popup
          data-slot="command-palette"
          className="fixed top-[15%] left-1/2 z-50 flex max-h-[min(28rem,70vh)] w-full max-w-[calc(100%-2rem)] -translate-x-1/2 flex-col overflow-hidden rounded-xl bg-popover text-sm text-popover-foreground shadow-lg ring-1 ring-foreground/10 duration-100 outline-none sm:max-w-lg data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95"
        >
          <Dialog.Title className="sr-only">{labels.title}</Dialog.Title>
          <div className="flex items-center gap-2 border-b px-3">
            <SearchIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
            <input
              ref={input}
              role="combobox"
              aria-expanded
              aria-controls={`${id}-list`}
              aria-autocomplete="list"
              aria-label={labels.title}
              aria-activedescendant={current >= 0 ? optionId(current) : undefined}
              autoComplete="off"
              value={query}
              placeholder={labels.placeholder}
              onChange={(event) => {
                setQuery(event.target.value);
                setActiveId(undefined);
              }}
              onKeyDown={onKeyDown}
              className="h-11 min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground"
            />
          </div>
          {filtering ? (
            <div role="group" aria-label={labels.filters} className="flex flex-wrap gap-1 border-b px-2 py-1.5">
              {filters.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={item.id === filter}
                  onClick={() => {
                    onFilterChange?.(item.id);
                    setActiveId(undefined);
                  }}
                  className={cn(action, item.id === filter && "bg-accent font-medium text-accent-foreground")}
                >
                  {item.label}
                </button>
              ))}
            </div>
          ) : null}
          <div id={`${id}-list`} role="listbox" aria-label={labels.title} className="overflow-y-auto p-1">
            {flat.length === 0 ? (
              <p className="px-2 py-6 text-center text-muted-foreground">{labels.empty}</p>
            ) : (
              shown.map((section, group) => (
                <div
                  key={section.key}
                  role="group"
                  {...(section.label === undefined ? {} : { "aria-labelledby": `${id}-${section.key}` })}
                  className="py-1"
                >
                  {section.label === undefined ? null : (
                    <div id={`${id}-${section.key}`} className="px-2 py-1 text-xs font-medium text-muted-foreground">
                      {section.label}
                    </div>
                  )}
                  {section.items.map((item, row) => {
                    const index = offsets[group]! + row;
                    return (
                      <div
                        key={item.id}
                        id={optionId(index)}
                        role="option"
                        aria-selected={index === current}
                        aria-disabled={item.disabled === true ? true : undefined}
                        onPointerMove={() => {
                          if (item.disabled !== true) setActiveId(item.id);
                        }}
                        onClick={() => run(item)}
                        className={cn(
                          "flex cursor-default items-center gap-2 rounded-md px-2 py-1.5 select-none [&_svg]:size-4 [&_svg]:shrink-0",
                          index === current && "bg-accent text-accent-foreground",
                          item.disabled === true && "opacity-50",
                        )}
                      >
                        {item.icon}
                        <span className="flex-1 truncate">{item.label}</span>
                        {starred.has(item.id) && labels.favourite !== undefined ? (
                          <>
                            <StarIcon aria-hidden className="text-muted-foreground" />
                            <span className="sr-only">{labels.favourite}</span>
                          </>
                        ) : null}
                        {item.shortcut === undefined ? null : (
                          <span className="flex gap-1">
                            {formatShortcut(item.shortcut, {
                              ...(platform === undefined ? {} : { platform }),
                              ...(labels.keys === undefined ? {} : { names: labels.keys }),
                            }).map((key, index) => (
                              <Kbd key={index}>{key}</Kbd>
                            ))}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              ))
            )}
          </div>
          {canStar || canClear ? (
            <div className="flex items-center justify-between gap-2 border-t px-2 py-1.5">
              {canStar && activeItem !== undefined ? (
                <button type="button" onClick={() => onToggleFavourite?.(activeItem.id)} className={action}>
                  {starred.has(activeItem.id) ? removeFavourite(activeItem.label) : addFavourite(activeItem.label)}
                </button>
              ) : (
                <span />
              )}
              {canClear ? (
                <button
                  type="button"
                  disabled={!recent.some((item) => entries.has(item))}
                  onClick={() => {
                    onClearHistory?.();
                    input.current?.focus();
                  }}
                  className={action}
                >
                  {clearHistory}
                </button>
              ) : null}
            </div>
          ) : null}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export { CommandPalette };
