// A command palette in a dialog: a search box over commands in groups, each
// with an icon and its shortcut keys. Typing narrows the list, also by hidden
// keywords and without regard to accents; the arrow keys move through it,
// Enter runs a command, and running one closes the palette. After the
// CommandPalette of the Bodyshell Vue template, on Base UI.
import { Dialog } from "@base-ui/react/dialog";
import { cn } from "cn";
import { SearchIcon } from "lucide-react";
import { type KeyboardEvent, type ReactNode, useEffect, useId, useMemo, useState } from "react";

import { Kbd } from "./kbd.tsx";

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

export interface CommandPaletteLabels {
  /** Names the palette for a screen reader. */
  readonly title: string;
  readonly placeholder: string;
  /** Shown when no command matches what was typed. */
  readonly empty: string;
}

// Lower case and without accents, so that "eclair" finds "Éclair".
const fold = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

function CommandPalette({
  groups,
  open,
  onOpenChange,
  onSelect,
  labels,
}: {
  readonly groups: ReadonlyArray<CommandGroup>;
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  /** A command was run; the palette is closed by then. */
  readonly onSelect: (id: string) => void;
  readonly labels: CommandPaletteLabels;
}) {
  const id = useId();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  // The groups with the commands that match every word typed.
  const shown = useMemo(() => {
    const words = fold(query)
      .split(/\s+/)
      .filter((word) => word !== "");
    return groups
      .map((group) => ({
        ...group,
        items: group.items.filter((item) => {
          const text = fold(`${item.label} ${item.keywords ?? ""}`);
          return words.every((word) => text.includes(word));
        }),
      }))
      .filter((group) => group.items.length > 0);
  }, [groups, query]);
  const flat = shown.flatMap((group) => group.items);
  const usable = (index: number) => flat[index] !== undefined && flat[index]?.disabled !== true;
  const current = usable(active) ? active : flat.findIndex((item) => item.disabled !== true);
  const optionId = (index: number) => `${id}-option-${index}`;

  useEffect(() => {
    if (!open) {
      setQuery("");
      setActive(0);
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
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (flat.length > 0) setActive(step(current, event.key === "ArrowDown" ? 1 : -1));
    } else if (event.key === "Enter") {
      const item = flat[current];
      if (item !== undefined) {
        event.preventDefault();
        run(item);
      }
    }
  };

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
                setActive(0);
              }}
              onKeyDown={onKeyDown}
              className="h-11 min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground"
            />
          </div>
          <div id={`${id}-list`} role="listbox" aria-label={labels.title} className="overflow-y-auto p-1">
            {flat.length === 0 ? (
              <p className="px-2 py-6 text-center text-muted-foreground">{labels.empty}</p>
            ) : (
              shown.map((group, number) => (
                <div
                  key={group.label ?? number}
                  role="group"
                  {...(group.label === undefined ? {} : { "aria-labelledby": `${id}-group-${number}` })}
                  className="py-1"
                >
                  {group.label === undefined ? null : (
                    <div id={`${id}-group-${number}`} className="px-2 py-1 text-xs font-medium text-muted-foreground">
                      {group.label}
                    </div>
                  )}
                  {group.items.map((item) => {
                    const index = flat.indexOf(item);
                    return (
                      <div
                        key={item.id}
                        id={optionId(index)}
                        role="option"
                        aria-selected={index === current}
                        aria-disabled={item.disabled === true ? true : undefined}
                        onPointerMove={() => {
                          if (item.disabled !== true) setActive(index);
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
                        {item.shortcut === undefined ? null : (
                          <span className="flex gap-1">
                            {item.shortcut.map((key) => (
                              <Kbd key={key}>{key}</Kbd>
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
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export { CommandPalette };
