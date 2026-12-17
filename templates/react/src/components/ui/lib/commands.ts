// Build the catalogue with the current translations. Only IDs and scopes are used for dispatch.
export type CommandSurface = "palette" | "context" | "dropdown";

export interface CommandDefinition<Icon = unknown> {
  readonly id: string;
  readonly scope: string;
  readonly surfaces: readonly CommandSurface[];
  readonly group: string;
  readonly label: string;
  readonly icon?: Icon;
  readonly keywords?: string;
  readonly shortcut?: readonly string[];
  readonly available?: () => boolean;
  readonly checked?: () => boolean;
  readonly separated?: boolean;
  readonly danger?: boolean;
  readonly run: () => void;
}

export function commandText(item: { readonly label: string; readonly keywords?: string }) {
  return `${item.label} ${item.keywords ?? ""}`;
}

/** Lower case, without accents or ligatures: "eclair" finds "Éclair" and "oeuvre" finds "Œuvre". */
export function foldText(text: string) {
  return text
    .normalize("NFKD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/œ/g, "oe")
    .replace(/æ/g, "ae")
    .replace(/ß/g, "ss")
    .replace(/[‘’ʼ]/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

const wordsOf = (text: string) => text.split(/[^\p{L}\p{N}]+/u).filter((word) => word !== "");

// Edits between two words, a swap of neighbours counting as one.
function edits(a: string, b: string) {
  const rows = [Array.from({ length: b.length + 1 }, (_, j) => j)];
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      row[j] = Math.min(rows[i - 1]![j]! + 1, row[j - 1]! + 1, rows[i - 1]![j - 1]! + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        row[j] = Math.min(row[j]!, rows[i - 2]![j - 2]! + 1);
      }
    }
    rows.push(row);
  }
  return rows[a.length]![b.length]!;
}

// The fewest edits that turn a typed word into a word, or into its beginning while it is being typed.
// Short words must be exact: one edit is allowed from four letters, two from eight.
function typo(typed: string, word: string) {
  const allowed = typed.length >= 8 ? 2 : typed.length >= 4 ? 1 : 0;
  if (allowed === 0) return Infinity;
  const lengths = [word.length, typed.length - 1, typed.length, typed.length + 1].filter(
    (length) => length > 0 && length <= word.length,
  );
  const best = Math.min(...lengths.map((length) => edits(typed, word.slice(0, length))));
  return best <= allowed ? best : Infinity;
}

/**
 * How well a command matches a search, lower being better, or undefined when it does not match. In order: the
 * whole label, the label's beginning, the beginnings of its words, words inside the label, words found in the
 * keywords, then words with small typing mistakes, fewer mistakes first. Case and accents never count.
 */
export function commandRank(item: { readonly label: string; readonly keywords?: string }, query: string) {
  return rankWith(item, queryTerms(query));
}

// A search often compares the same verb against hundreds of rows. Keep the
// edit distances for one query only, including misses.
function queryTerms(query: string) {
  const typed = foldText(query);
  const words = wordsOf(typed);
  const distances = new Map<string, number>();
  function distance(word: string, other: string) {
    if (word.length < 4) return Infinity;
    const key = word + ":" + other;
    const cached = distances.get(key);
    if (cached !== undefined) return cached;
    const result = typo(word, other);
    distances.set(key, result);
    return result;
  }
  return { typed, words, distance };
}

function rankWith(
  item: { readonly label: string; readonly keywords?: string },
  { typed, words, distance }: ReturnType<typeof queryTerms>,
) {
  if (typed === "") return 0;
  const label = foldText(item.label);
  const keywords = foldText(item.keywords ?? "");
  if (label === typed) return 0;
  if (label.startsWith(typed)) return 1;
  // Punctuation alone is looked for as written.
  if (words.length === 0) return label.includes(typed) ? 3 : keywords.includes(typed) ? 4 : undefined;
  const labelWords = wordsOf(label);
  if (words.every((word) => labelWords.some((other) => other.startsWith(word)))) return 2;
  if (words.every((word) => label.includes(word))) return 3;
  if (words.every((word) => label.includes(word) || keywords.includes(word))) return 4;
  const known = [...labelWords, ...wordsOf(keywords)];
  let mistakes = 0;
  for (const word of words) {
    if (label.includes(word) || keywords.includes(word)) continue;
    mistakes += Math.min(...known.map((other) => distance(word, other)));
  }
  return Number.isFinite(mistakes) ? 4 + mistakes : undefined;
}

/** The items that match a search, best first. Equal matches keep their order; an empty search keeps them all. */
export function searchCommands<T extends { readonly label: string; readonly keywords?: string }>(
  items: readonly T[],
  query: string,
): T[] {
  const terms = queryTerms(query);
  return items
    .map((item, index) => ({ item, index, rank: rankWith(item, terms) }))
    .filter((entry): entry is { item: T; index: number; rank: number } => entry.rank !== undefined)
    .sort((a, b) => a.rank - b.rank || a.index - b.index)
    .map((entry) => entry.item);
}

/** Where favourites and history are kept: `localStorage`, or anything with the same two methods. */
export interface CommandStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/** Favourite commands, and the commands run lately, newest first. Only IDs are kept. */
export interface CommandMemory {
  readonly favourites: readonly string[];
  readonly recent: readonly string[];
}

const strings = (value: unknown) =>
  Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];

/**
 * Favourites and history kept under `key`. Every read and write takes the IDs the app allows, such as those of
 * its palette: anything else is dropped, so a removed command or module leaves nothing behind once a change
 * is saved. Without a storage the memory lasts as long as the page.
 */
export function createCommandMemory(storage: CommandStorage | undefined, key: string, limit = 5) {
  let current: CommandMemory = { favourites: [], recent: [] };
  if (storage) {
    try {
      const saved: unknown = JSON.parse(storage.getItem(key) ?? "{}");
      const value = (saved ?? {}) as Partial<Record<keyof CommandMemory, unknown>>;
      current = { favourites: strings(value.favourites), recent: strings(value.recent) };
    } catch {
      // An unreadable value counts as an empty memory.
    }
  }

  const keep = (memory: CommandMemory, allowed: Iterable<string>): CommandMemory => {
    const ids = new Set(allowed);
    const clean = (list: readonly string[]) => [...new Set(list)].filter((id) => ids.has(id));
    return { favourites: clean(memory.favourites), recent: clean(memory.recent).slice(0, limit) };
  };

  const save = (memory: CommandMemory, allowed: Iterable<string>) => {
    current = keep(memory, allowed);
    try {
      storage?.setItem(key, JSON.stringify(current));
    } catch {
      // A full or blocked storage keeps the memory for this page only.
    }
    return current;
  };

  return {
    read: (allowed: Iterable<string>) => keep(current, allowed),
    /** Adds a command to the favourites, or removes it. */
    toggleFavourite(id: string, allowed: Iterable<string>) {
      const { favourites } = current;
      const next = favourites.includes(id) ? favourites.filter((item) => item !== id) : [...favourites, id];
      return save({ ...current, favourites: next }, allowed);
    },
    /** Puts a command that has just run at the top of the history. */
    record: (id: string, allowed: Iterable<string>) =>
      save({ ...current, recent: [id, ...current.recent.filter((item) => item !== id)] }, allowed),
    /** Empties the history and keeps the favourites. */
    clearHistory: (allowed: Iterable<string>) => save({ ...current, recent: [] }, allowed),
  };
}

/** Apple systems show keys as signs and use ⌘ where other systems use Ctrl. */
export type ShortcutPlatform = "apple" | "other";

/** The platform the app runs on, read from the browser: `apple` on a Mac, an iPhone or an iPad. */
export function shortcutPlatform(agent: string = globalThis.navigator?.userAgent ?? ""): ShortcutPlatform {
  return /Mac|iPhone|iPad|iPod/.test(agent) ? "apple" : "other";
}

const aliases = new Map([
  ["control", "ctrl"],
  ["cmd", "meta"],
  ["command", "meta"],
  ["⌘", "meta"],
  ["option", "alt"],
  ["del", "delete"],
  ["esc", "escape"],
  ["return", "enter"],
  ["spacebar", "space"],
]);
const modifiers = ["ctrl", "alt", "shift", "meta"];

// A key's name in lower case, its alias resolved. Mod is ⌘ on Apple systems and Ctrl elsewhere.
function keyName(key: string, platform: ShortcutPlatform) {
  const name = key.trim().toLowerCase();
  if (name === "mod") return platform === "apple" ? "meta" : "ctrl";
  return aliases.get(name) ?? name;
}

// A shortcut is one chord. Modifier order, case and common key aliases do not distinguish bindings.
function chord(keys: readonly string[], platform: ShortcutPlatform) {
  const parts = keys.map((key) => keyName(key, platform));
  const primary = parts.filter((key) => !modifiers.includes(key));
  if (parts.includes("") || primary.length !== 1 || new Set(parts).size !== parts.length) {
    return undefined;
  }
  return JSON.stringify(parts.sort());
}

// The key of a chord and its modifiers. `command` is ⌘ on Apple systems and Ctrl elsewhere.
function parse(keys: readonly string[], platform: ShortcutPlatform) {
  const parts = keys.map((key) => keyName(key, platform));
  const [ctrl, alt, shift, meta] = modifiers.map((modifier) => parts.includes(modifier));
  return {
    key: parts.find((part) => !modifiers.includes(part)) ?? "",
    ctrl: ctrl === true,
    alt: alt === true,
    shift: shift === true,
    meta: meta === true,
    command: parts.includes(platform === "apple" ? "meta" : "ctrl"),
  };
}

/** Names of keys in the app's language, for systems other than Apple's. A key without one is shown as written. */
export interface ShortcutNames {
  readonly ctrl?: string;
  readonly alt?: string;
  readonly shift?: string;
  readonly meta?: string;
  readonly delete?: string;
  readonly backspace?: string;
  readonly enter?: string;
  readonly escape?: string;
  readonly space?: string;
}

/** How to show a shortcut: the platform, found from the browser by default, and the names of its keys. */
export interface ShortcutDisplay {
  readonly platform?: ShortcutPlatform;
  readonly names?: ShortcutNames;
}

const named = ["ctrl", "alt", "shift", "meta", "delete", "backspace", "enter", "escape", "space"] as const;
const signs = new Map([
  ["ctrl", "⌃"],
  ["alt", "⌥"],
  ["shift", "⇧"],
  ["meta", "⌘"],
  ["delete", "⌦"],
  ["backspace", "⌫"],
  ["enter", "↩"],
  ["escape", "⎋"],
  ["tab", "⇥"],
]);

/**
 * The keys of a shortcut as the platform shows them, one entry per key, modifiers first in the order Ctrl, Alt,
 * Shift, Meta. Apple systems get signs such as ⌘ and ⇧. Elsewhere Mod shows as Ctrl and the names given replace
 * the others, such as “Maj” for Shift in French.
 */
export function formatShortcut(keys: readonly string[], display: ShortcutDisplay = {}): string[] {
  const { platform = shortcutPlatform(), names = {} } = display;
  const rank = (name: string) => (modifiers.includes(name) ? modifiers.indexOf(name) : modifiers.length);
  return keys
    .map((key) => ({ key: key.trim(), name: keyName(key, platform) }))
    .sort((a, b) => rank(a.name) - rank(b.name))
    .map(({ key, name }) => {
      const sign = platform === "apple" ? signs.get(name) : undefined;
      if (sign !== undefined) return sign;
      const word = named.find((item) => item === name);
      const translated = word === undefined ? undefined : names[word];
      if (translated !== undefined) return translated;
      if (key.toLowerCase() === "mod") return "Ctrl";
      return key.length === 1 ? key.toUpperCase() : key;
    });
}

/** A shortcut as one piece of text: “⇧⌘P” on Apple systems, “Ctrl+Shift+P” elsewhere. */
export function shortcutText(keys: readonly string[], display: ShortcutDisplay = {}) {
  const platform = display.platform ?? shortcutPlatform();
  return formatShortcut(keys, { ...display, platform }).join(platform === "apple" ? "" : "+");
}

/** True when two lists of keys make the same chord, such as the keys pressed and a shortcut. */
export function sameShortcut(
  keys: readonly string[],
  shortcut: readonly string[],
  platform: ShortcutPlatform = shortcutPlatform(),
) {
  const key = chord(keys, platform);
  return key !== undefined && key === chord(shortcut, platform);
}

/** The parts of a keyboard event a shortcut needs, as the DOM's `KeyboardEvent` gives them. */
export interface ShortcutEvent {
  readonly key: string;
  readonly code?: string;
  readonly ctrlKey: boolean;
  readonly altKey: boolean;
  readonly shiftKey: boolean;
  readonly metaKey: boolean;
  readonly repeat?: boolean;
  readonly isComposing?: boolean;
  readonly keyCode?: number;
  readonly defaultPrevented?: boolean;
  readonly target?: EventTarget | null;
  preventDefault(): void;
}

/** True while an input method composes text. Its keys are its own, Enter and Escape included. */
export function isComposing(event: Pick<ShortcutEvent, "key" | "isComposing" | "keyCode">) {
  return event.isComposing === true || event.keyCode === 229 || event.key === "Process";
}

const lone = ["Control", "Alt", "AltGraph", "Shift", "Meta", "OS", "Fn", "CapsLock", "Dead", "Unidentified", "Process"];

/** The chord a key press makes, such as `["Ctrl", "Shift", "P"]`, or undefined for a modifier alone or a dead key. */
export function shortcutOf(event: ShortcutEvent): string[] | undefined {
  let key = event.key;
  // Option on a Mac turns a letter into a sign or a dead key: the key's place names the shortcut.
  const place = /^(?:Key([A-Z])|Digit([0-9]))$/.exec(event.code ?? "");
  if (event.altKey && place) key = place[1] ?? place[2] ?? key;
  if (key === "" || lone.includes(key)) return undefined;
  if (key === " ") key = "Space";
  return [
    ...(event.ctrlKey ? ["Ctrl"] : []),
    ...(event.altKey ? ["Alt"] : []),
    ...(event.shiftKey ? ["Shift"] : []),
    ...(event.metaKey ? ["Meta"] : []),
    key.length === 1 ? key.toUpperCase() : key,
  ];
}

const moving = ["arrowleft", "arrowright", "arrowup", "arrowdown", "home", "end", "pageup", "pagedown"];
// Letters that a Mac text field reads with Control, after Emacs: Control+A goes to the start of the line.
const appleControl = "abdefhknopty";

/**
 * True when the keys type or edit text, so that a field keeps them: characters with or without Shift or Option
 * (AltGr elsewhere), moving and selecting, deleting, Enter, Space, Tab, select all, the clipboard and undo.
 */
export function editsText(keys: readonly string[], platform: ShortcutPlatform = shortcutPlatform()) {
  const { key, ctrl, alt, meta, command } = parse(keys, platform);
  if (moving.includes(key) || key === "backspace" || key === "delete") return true;
  if (key === "enter" || key === "space" || key === "tab") return !ctrl && !meta;
  if ([...key].length !== 1) return false;
  if (!ctrl && !meta) return true;
  if (platform === "other" && ctrl && alt && !meta) return true;
  if (command && !alt && "acvxyz".includes(key)) return true;
  return platform === "apple" && ctrl && !alt && !meta && appleControl.includes(key);
}

/**
 * True for keys the browser or the system keeps: Tab and its variants move the focus or switch windows; others
 * close, reload or open a window or a tab, or show the address bar, full screen or the developer tools. The
 * Windows key belongs to the system.
 */
export function reservedShortcut(keys: readonly string[], platform: ShortcutPlatform = shortcutPlatform()) {
  const { key, ctrl, alt, meta, command } = parse(keys, platform);
  if (key === "tab" || key === "f5" || key === "f11" || key === "f12") return true;
  if (platform === "other" && (meta || (alt && key === "f4"))) return true;
  const other = platform === "apple" ? ctrl : meta;
  return command && !alt && !other && "wtnqrl".includes(key) && key.length === 1;
}

/** True when an element takes text: a text field, a list to choose from, an editable area or a text role. */
export function isEditable(target: EventTarget | null | undefined) {
  if (typeof Element === "undefined" || !(target instanceof Element)) return false;
  if (target instanceof HTMLElement && target.isContentEditable) return true;
  if (target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement) return true;
  const buttons = ["button", "checkbox", "radio", "range", "color", "file", "submit", "reset", "image"];
  if (target instanceof HTMLInputElement) return !buttons.includes(target.type);
  return /^(textbox|searchbox|combobox|spinbutton)$/.test(target.getAttribute("role") ?? "");
}

/**
 * True when a surface the router does not know holds the keys: the key comes from a dialog or a menu, or a modal
 * dialog, an alert or a menu is open.
 */
export function modalOpen(event: Pick<ShortcutEvent, "target">) {
  if (typeof document === "undefined") return false;
  // A surface fading out after it closed no longer takes keys.
  const open = ':not([data-closed]):not([data-ending-style]):not([data-state="closed"])';
  const surfaces = ['[role="dialog"]', '[role="alertdialog"]', '[role="menu"]'].map((role) => role + open).join(", ");
  if (typeof Element !== "undefined" && event.target instanceof Element && event.target.closest(surfaces)) return true;
  const blocking = ['[aria-modal="true"]', '[role="alertdialog"]', '[role="menu"]'].map((role) => role + open);
  return document.querySelector(blocking.join(", ")) !== null;
}

/** Who answers a key, first to last: the open dialog, the focused component, the page, then the app. */
export const shortcutLayers = ["dialog", "component", "page", "app"] as const;
export type ShortcutLayer = (typeof shortcutLayers)[number];

/** Anything that can say whether it contains the element with the focus, such as a DOM element. */
export interface ShortcutArea {
  contains(other: never): boolean;
}

export interface ShortcutBinding {
  readonly layer: ShortcutLayer;
  /** The element of a dialog or a component. A component answers only while the focus is inside it. */
  readonly element?: () => ShortcutArea | null | undefined;
  /** False while the binding is off, such as a closed dialog or a page out of view. */
  readonly active?: () => boolean;
  /** True when a key held down repeats the action, as for moving. Off for toggles and submissions. */
  readonly repeat?: boolean;
  /** True when the keys belong to this binding, whether or not its action can run now. */
  readonly claims: (keys: readonly string[]) => boolean;
  /** Runs the action and returns false when it cannot run now. The key is taken either way. */
  readonly run: (keys: readonly string[]) => boolean;
}

/** The layer that took a key, and whether its action ran. */
export interface ShortcutResult {
  readonly layer: ShortcutLayer;
  readonly ran: boolean;
}

export interface ShortcutRouterOptions {
  readonly platform?: ShortcutPlatform;
  /** Whether the element with the focus takes text. `isEditable` by default. */
  readonly editable?: (target: EventTarget | null | undefined) => boolean;
  /** Whether a surface the router does not know holds the keys. `modalOpen` by default. */
  readonly modal?: (event: ShortcutEvent) => boolean;
}

/**
 * Gives each key press to one binding at most. Keys go first to an input method that is composing, to the host
 * for reserved keys and to a field for the keys that edit text. Then the most recent open dialog takes the key
 * and blocks everything behind it, after the components inside it that have the focus. Without a dialog, the
 * focused components answer from the innermost out, then the pages, then the app. The first binding that claims
 * the keys takes them, runs its action if it can and consumes the event.
 */
export function createShortcutRouter(options: ShortcutRouterOptions = {}) {
  const platform = options.platform ?? shortcutPlatform();
  const editable = options.editable ?? isEditable;
  const modal = options.modal ?? modalOpen;
  const bindings: ShortcutBinding[] = [];
  const area = (binding: ShortcutBinding) => binding.element?.() ?? undefined;
  const holds = (outer: ShortcutArea | undefined, inner: unknown) =>
    outer !== undefined && inner !== undefined && inner !== null && outer.contains(inner as never);

  function order(event: ShortcutEvent) {
    const live = bindings.filter((binding) => binding.active?.() !== false).reverse();
    const of = (layer: ShortcutLayer) => live.filter((binding) => binding.layer === layer);
    const focused = of("component")
      .filter((binding) => holds(area(binding), event.target))
      .sort((a, b) => (holds(area(a), area(b)) ? 1 : holds(area(b), area(a)) ? -1 : 0));
    const [dialog] = of("dialog");
    if (dialog !== undefined) {
      const inside = area(dialog);
      return [...focused.filter((binding) => inside === undefined || holds(inside, area(binding))), dialog];
    }
    if (modal(event)) return focused;
    return [...focused, ...of("page"), ...of("app")];
  }

  /** Gives a key press to the binding it belongs to. Returns what took it, or undefined when nothing did. */
  function handle(event: ShortcutEvent): ShortcutResult | undefined {
    if (event.defaultPrevented === true || isComposing(event)) return undefined;
    const keys = shortcutOf(event);
    if (keys === undefined || reservedShortcut(keys, platform)) return undefined;
    if (editable(event.target) && editsText(keys, platform)) return undefined;
    for (const binding of order(event)) {
      if (!binding.claims(keys)) continue;
      event.preventDefault();
      const ran = (event.repeat !== true || binding.repeat === true) && binding.run(keys);
      return { layer: binding.layer, ran };
    }
    return undefined;
  }

  return {
    platform,
    /** Adds a binding; the most recent one comes first in its layer. Returns what removes it. */
    add(binding: ShortcutBinding) {
      bindings.push(binding);
      return () => {
        const index = bindings.indexOf(binding);
        if (index >= 0) bindings.splice(index, 1);
      };
    },
    handle,
    /** Listens to key presses on a window or a document, after the elements had their turn. Returns what stops it. */
    listen(target: Pick<EventTarget, "addEventListener" | "removeEventListener"> = window) {
      const listener = (event: Event) => void handle(event as KeyboardEvent);
      target.addEventListener("keydown", listener);
      return () => target.removeEventListener("keydown", listener);
    },
  };
}

/** Options of a catalogue. `platform` decides whether Mod is ⌘ or Ctrl, found from the browser by default. */
export interface CommandCatalogOptions {
  readonly platform?: ShortcutPlatform;
}

export function createCommandCatalog<Icon = unknown>(
  definitions: readonly CommandDefinition<Icon>[],
  options: CommandCatalogOptions = {},
) {
  const platform = options.platform ?? shortcutPlatform();
  const byId = new Map<string, CommandDefinition<Icon>>();
  const bindings = new Map<string, Map<string, CommandDefinition<Icon>>>();
  for (const definition of definitions) {
    const command = {
      ...definition,
      surfaces: [...definition.surfaces],
      ...(definition.shortcut && { shortcut: [...definition.shortcut] }),
    };
    const { id, scope, shortcut } = command;
    if (!id.trim() || !scope.trim()) throw new Error("Commands need an ID and a scope");
    if (byId.has(id)) throw new Error("Duplicate command ID: " + id);
    byId.set(id, command);
    if (!shortcut) continue;
    const scoped = bindings.get(scope) ?? new Map<string, CommandDefinition<Icon>>();
    const key = chord(shortcut, platform);
    if (!key) throw new Error("Invalid shortcut: " + shortcut.join("+"));
    const conflict = scoped.get(key);
    if (conflict) throw new Error(`Shortcut conflict in ${scope}: ${conflict.id} and ${id}`);
    scoped.set(key, command);
    bindings.set(scope, scoped);
  }

  function items(scope: string, surface: CommandSurface) {
    return Array.from(byId.values())
      .filter((c) => c.scope === scope && c.surfaces.includes(surface))
      .map((c) => ({
        id: c.id,
        label: c.label,
        disabled: c.available?.() === false,
        ...(c.icon !== undefined && { icon: c.icon }),
        ...(c.shortcut && { shortcut: [...c.shortcut] }),
        ...(c.keywords && { keywords: c.keywords }),
        ...(c.checked && { checked: c.checked() }),
        ...(c.danger && { danger: true }),
        ...(c.separated && { separated: true }),
      }));
  }

  function groups(scope: string) {
    const entries = items(scope, "palette");
    const grouped = new Map<string, typeof entries>();
    for (const entry of entries) {
      const group = byId.get(entry.id)!.group;
      const list = grouped.get(group) ?? [];
      list.push(entry);
      grouped.set(group, list);
    }
    return Array.from(grouped, ([label, items]) => ({ label, items }));
  }

  function execute(command?: CommandDefinition<Icon>) {
    if (!command || command.available?.() === false) return false;
    command.run();
    return true;
  }

  function run(scope: string, surface: CommandSurface, id: string) {
    const command = byId.get(id);
    return command?.scope === scope && command.surfaces.includes(surface) && execute(command);
  }

  const bound = (scope: string, keys: readonly string[]) => {
    const key = chord(keys, platform);
    return key === undefined ? undefined : bindings.get(scope)?.get(key);
  };

  function runShortcut(scope: string, keys: readonly string[]) {
    return execute(bound(scope, keys));
  }

  /** True when a command of the scope has this shortcut, whether or not it can run now. */
  function binds(scope: string, keys: readonly string[]) {
    return bound(scope, keys) !== undefined;
  }

  /** A binding for the shortcut router that answers the shortcuts of one scope. */
  function binding(
    layer: ShortcutLayer,
    scope: string,
    fields: Omit<ShortcutBinding, "layer" | "claims" | "run"> = {},
  ) {
    return {
      ...fields,
      layer,
      claims: (keys: readonly string[]) => binds(scope, keys),
      run: (keys: readonly string[]) => runShortcut(scope, keys),
    };
  }

  return { items, groups, run, runShortcut, binds, binding };
}
