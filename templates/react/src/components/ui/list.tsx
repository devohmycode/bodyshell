// A list of items to choose from, one at a time or several (`multiple`):
// the arrows, Home, End and first letters move, Enter or a double click
// opens. The selection shows in the accent colour. On the listbox pattern of
// WAI-ARIA, with one tab stop for the list.
import { cn } from "cn";
import { CheckIcon } from "lucide-react";
import { type KeyboardEvent, type MouseEvent, type ReactNode, useLayoutEffect, useRef, useState } from "react";
import { listMotion } from "./lib/list-motion.ts";

interface ListItem {
  /** Tells the item from the others: what the selection holds. */
  readonly value: string;
  readonly label: string;
  /** A quiet line under the label. */
  readonly description?: string;
  /** Drawn before the label, such as a Lucide icon. */
  readonly icon?: ReactNode;
  readonly disabled?: boolean;
}

interface ListLabels {
  /** Shown when there are no items. */
  readonly empty: string;
}

/** How long typed letters add up to one search, in milliseconds. */
const TYPING_PAUSE = 500;

// Letters match whatever their case and accents: "é" finds "Été" and "ete".
const same = (a: string, b: string): boolean => a.localeCompare(b, undefined, { sensitivity: "base" }) === 0;

function List({
  items,
  value,
  onValueChange,
  multiple = false,
  onOpen,
  label,
  labels,
  className,
}: {
  readonly items: ReadonlyArray<ListItem>;
  /** The values of the selected items: one at most, unless `multiple`. */
  readonly value: ReadonlyArray<string>;
  readonly onValueChange: (value: Array<string>) => void;
  /**
   * Several items can be selected: a click or Space toggles one, Shift with a
   * click or the arrows adds a range, Ctrl+A takes them all.
   */
  readonly multiple?: boolean;
  /** Called with an item's value on Enter or a double click. */
  readonly onOpen?: (value: string) => void;
  /** Names the list for a screen reader. */
  readonly label: string;
  readonly labels: ListLabels;
  /** Give it a `max-h-*` and the items scroll inside. */
  readonly className?: string;
}) {
  const selected = new Set(value);
  const usable = (index: number): boolean => index >= 0 && index < items.length && items[index]?.disabled !== true;
  // The item the Tab key lands on: the last one moved to, else the first selected, else the first.
  const [active, setActive] = useState<string | undefined>(undefined);
  const activeIndex = items.findIndex((item, index) => item.value === active && usable(index));
  const selectedIndex = items.findIndex((item, index) => selected.has(item.value) && usable(index));
  const current =
    activeIndex >= 0 ? activeIndex : selectedIndex >= 0 ? selectedIndex : items.findIndex((_, index) => usable(index));
  const elements = useRef(new Map<string, HTMLLIElement>());
  // Where a range starts (Shift), with the selection that stood when it was set.
  const anchor = useRef<{ readonly value: string; readonly base: ReadonlyArray<string> } | undefined>(undefined);
  const typed = useRef({ text: "", at: 0 });
  const list = useRef<HTMLUListElement>(null);
  const [motion] = useState(listMotion);
  useLayoutEffect(() => motion.dispose, [motion]);
  useLayoutEffect(() => motion.update(list.current));

  /** The next item that can be chosen after `from` (excluded), going by `step`; -1 when there is none. */
  const next = (from: number, step: 1 | -1): number => {
    for (let index = from + step; index >= 0 && index < items.length; index += step) if (usable(index)) return index;
    return -1;
  };
  const first = next(-1, 1);
  const last = next(items.length, -1);

  // Keeps the items' order, whatever the order they were picked in.
  const commit = (values: ReadonlySet<string>): void => {
    onValueChange(items.filter((item) => values.has(item.value)).map((item) => item.value));
  };
  const focus = (index: number): void => {
    const item = items[index];
    if (item === undefined) return;
    setActive(item.value);
    elements.current.get(item.value)?.focus();
  };
  const setAnchor = (index: number, base: ReadonlyArray<string>): void => {
    const item = items[index];
    if (item !== undefined) anchor.current = { value: item.value, base };
  };
  // A single list selects the item the focus moves to; a multiple one only moves.
  const moveTo = (index: number): void => {
    if (!usable(index)) return;
    focus(index);
    const item = items[index]!;
    if (!multiple) {
      if (!selected.has(item.value) || selected.size > 1) onValueChange([item.value]);
    } else setAnchor(index, value);
  };
  // The items from the anchor to `index`, added to what was selected when the anchor was set.
  const extendTo = (index: number): void => {
    if (!usable(index)) return;
    focus(index);
    const start = anchor.current === undefined ? -1 : items.findIndex((item) => item.value === anchor.current?.value);
    const from = start >= 0 ? start : index;
    const values = new Set(anchor.current?.base ?? value);
    for (let i = Math.min(from, index); i <= Math.max(from, index); i += 1) if (usable(i)) values.add(items[i]!.value);
    if (start < 0) setAnchor(index, value);
    commit(values);
  };
  const toggle = (index: number): void => {
    const item = items[index];
    if (item === undefined || !usable(index)) return;
    const values = new Set(selected);
    if (values.has(item.value)) values.delete(item.value);
    else values.add(item.value);
    commit(values);
    setAnchor(index, [...values]);
  };
  const choose = (index: number): void => {
    if (multiple) toggle(index);
    else moveTo(index);
  };

  // Typed letters jump to the next item whose label starts with them; one
  // letter pressed again and again walks through the items that start with it.
  const search = (key: string, at: number): void => {
    const text = at - typed.current.at > TYPING_PAUSE ? key : typed.current.text + key;
    typed.current = { text, at };
    const letters = [...text];
    const repeated = letters.every((letter) => same(letter, letters[0]!));
    const needle = repeated ? letters[0]! : text;
    const start = repeated ? current + 1 : Math.max(current, 0);
    for (let step = 0; step < items.length; step += 1) {
      const index = (start + step) % items.length;
      const item = items[index]!;
      if (usable(index) && same(item.label.slice(0, needle.length), needle)) {
        moveTo(index);
        return;
      }
    }
  };

  const onKeyDown = (event: KeyboardEvent<HTMLUListElement>): void => {
    const extend = multiple && event.shiftKey;
    const typing = event.timeStamp - typed.current.at <= TYPING_PAUSE && typed.current.text !== "";
    let handled = true;
    if (event.key === "ArrowDown") (extend ? extendTo : moveTo)(next(current, 1));
    else if (event.key === "ArrowUp") (extend ? extendTo : moveTo)(next(current, -1));
    else if (event.key === "Home") (extend ? extendTo : moveTo)(first);
    else if (event.key === "End") (extend ? extendTo : moveTo)(last);
    else if (event.key === "Enter") {
      const item = items[current];
      if (item !== undefined && usable(current)) onOpen?.(item.value);
    } else if (event.key === " " && typing) search(" ", event.timeStamp);
    else if (event.key === " ") (extend ? extendTo : choose)(current);
    else if (multiple && (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "a") {
      const all = items.filter((_, index) => usable(index)).map((item) => item.value);
      commit(new Set(all.every((v) => selected.has(v)) ? [] : all));
    } else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey)
      search(event.key, event.timeStamp);
    else handled = false;
    if (handled) event.preventDefault();
  };

  const onClick = (event: MouseEvent<HTMLLIElement>, index: number): void => {
    if (!usable(index)) return;
    if (multiple && event.shiftKey) extendTo(index);
    else {
      setActive(items[index]!.value);
      choose(index);
    }
  };

  if (items.length === 0) {
    return (
      <p
        data-slot="list"
        className={cn("rounded-xl border bg-card px-3 py-6 text-center text-sm text-muted-foreground", className)}
      >
        {labels.empty}
      </p>
    );
  }

  return (
    <ul
      ref={list}
      style={{ overflowAnchor: "none" }}
      data-slot="list"
      role="listbox"
      aria-label={label}
      aria-multiselectable={multiple || undefined}
      onKeyDown={onKeyDown}
      className={cn(
        // A column of flex rows: a grid would squeeze its rows once a max-height holds it.
        // No `overscroll-contain`: Chromium then keeps the wheel even from a list that does
        // not overflow, and the page stops scrolling under the pointer.
        "flex flex-col gap-px overflow-y-auto rounded-xl border bg-card p-1 text-sm",
        className,
      )}
    >
      {items.map((item, index) => {
        const isSelected = selected.has(item.value);
        const disabled = !usable(index);
        return (
          <li
            key={item.value}
            ref={(element) => {
              if (element === null) elements.current.delete(item.value);
              else elements.current.set(item.value, element);
            }}
            role="option"
            aria-selected={isSelected}
            aria-disabled={disabled || undefined}
            data-slot="list-item"
            data-list-key={item.value}
            data-selected={isSelected || undefined}
            // A disabled item takes no focus, not even from a click.
            tabIndex={disabled ? undefined : index === current ? 0 : -1}
            onClick={(event) => onClick(event, index)}
            onDoubleClick={() => {
              if (!disabled) onOpen?.(item.value);
            }}
            className={cn(
              "relative flex min-h-8 shrink-0 cursor-default items-center gap-2 rounded-md py-1.5 pr-2 pl-3 outline-none select-none hover:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset",
              isSelected && "bg-primary/12 hover:bg-primary/18",
              disabled && "opacity-50 hover:bg-transparent",
            )}
          >
            {multiple ? (
              <span
                aria-hidden
                className={cn(
                  // The box stands out from the card in both modes: a 3:1 edge, as WCAG asks of a control.
                  "grid size-4 shrink-0 place-items-center rounded-[4px] border border-muted-foreground/80 bg-background transition-colors dark:bg-foreground/4",
                  isSelected && "border-primary bg-primary text-primary-foreground dark:bg-primary",
                )}
              >
                {isSelected && <CheckIcon className="size-3" strokeWidth={3} />}
              </span>
            ) : (
              <span
                aria-hidden
                className={cn(
                  "absolute inset-y-1.5 left-0.5 w-[3px] rounded-full bg-primary transition-opacity",
                  !isSelected && "opacity-0",
                )}
              />
            )}
            {item.icon !== undefined && (
              <span aria-hidden className="flex shrink-0 text-muted-foreground [&_svg]:size-4">
                {item.icon}
              </span>
            )}
            <span className="grid min-w-0 flex-1">
              <span className="truncate">{item.label}</span>
              {item.description !== undefined && (
                <span className="truncate text-xs text-muted-foreground">{item.description}</span>
              )}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

export { List, type ListItem, type ListLabels };
