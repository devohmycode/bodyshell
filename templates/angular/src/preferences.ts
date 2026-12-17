// What this browser remembers for its user: the language, the mode, the themes,
// the font, the sidebar and the page's veil. Kept in localStorage under a key
// of the app's own (`STORAGE_KEY`), which may be missing or refuse writes (a
// private window, blocked site data): the defaults apply then. index.html
// reads the same key before the first paint.
import { signal } from "@angular/core";

import { STORAGE_PREFIX } from "./app";
import { defaults, readInteractions, type Interactions } from "./interactions";
import { isLanguage, type LanguageChoice } from "./i18n/languages";
import { readSidebarWidth, SIDEBAR_DEFAULT_WIDTH } from "./sidebar-width";
import { defaultVisualEffects, readVisualEffects, type VisualEffects } from "./visual-effects";

/** Light, dark, or the system's appearance. */
export const modes = ["system", "light", "dark"] as const;
export type Mode = (typeof modes)[number];

/** The interface's font: Atkinson Hyperlegible (styles.css), or the system's. */
export const fonts = ["atkinson", "system"] as const;
export type Font = (typeof fonts)[number];

/** A theme by id (bundled-themes.ts); null for the built-in one. */
const THEME_ID = /^[a-z0-9][a-z0-9-]{0,47}$/;
const readThemeId = (value: unknown): string | null =>
  typeof value === "string" && THEME_ID.test(value) ? value : null;

export interface Preferences {
  readonly interactions: Interactions;
  /** The interface's language, or "system" to follow the device (i18n/languages.ts). */
  readonly language: LanguageChoice;
  /** Light, dark, or the system's appearance. */
  readonly mode: Mode;
  /** The theme shown in light and the one in dark, by id, or null for the built-in one. */
  readonly lightTheme: string | null;
  readonly darkTheme: string | null;
  /** The font of the text and of the code (styles.css, `data-font` on <html>). */
  readonly font: Font;
  /** The sidebar is hidden on wide screens. */
  readonly sidebarCollapsed: boolean;
  /** The sidebar's width beside the page, in pixels (its edge sets it). */
  readonly sidebarWidth: number;
  /** A faint blurred image over the page (visual-effects.ts). Off by default. */
  readonly visualEffects: VisualEffects;
}

/** index.html reads this key too, before the first paint. */
export const STORAGE_KEY = `${STORAGE_PREFIX}.preferences`;

export const defaultPreferences: Preferences = {
  interactions: defaults,
  language: "system",
  mode: "system",
  lightTheme: null,
  darkTheme: null,
  font: "atkinson",
  sidebarCollapsed: false,
  sidebarWidth: SIDEBAR_DEFAULT_WIDTH,
  visualEffects: defaultVisualEffects,
};

function pick<A extends string>(allowed: ReadonlyArray<A>, value: unknown, fallback: A): A {
  return allowed.find((item) => item === value) ?? fallback;
}

/** Reads what was saved, field by field: a field that is no longer valid keeps its default. */
export function readPreferences(raw: string | null): Preferences {
  let saved: Record<string, unknown> = {};
  try {
    const parsed: unknown = raw === null ? {} : JSON.parse(raw);
    if (typeof parsed === "object" && parsed !== null) saved = parsed as Record<string, unknown>;
  } catch {
    // Unreadable: start again from the defaults.
  }
  return {
    interactions: readInteractions(saved["interactions"]),
    language: isLanguage(saved["language"]) ? saved["language"] : "system",
    mode: pick(modes, saved["mode"], defaultPreferences.mode),
    lightTheme: readThemeId(saved["lightTheme"]),
    darkTheme: readThemeId(saved["darkTheme"]),
    font: pick(fonts, saved["font"], defaultPreferences.font),
    sidebarCollapsed: saved["sidebarCollapsed"] === true,
    sidebarWidth: readSidebarWidth(saved["sidebarWidth"]),
    visualEffects: readVisualEffects(saved["visualEffects"]),
  };
}

function load(): Preferences {
  try {
    return readPreferences(globalThis.localStorage?.getItem(STORAGE_KEY) ?? null);
  } catch {
    return defaultPreferences;
  }
}

const current = signal<Preferences>(load());

/** The preferences, as a signal: a template or an effect that reads it follows each change. */
export const preferences = current.asReadonly();

function save(): void {
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(current()));
  } catch {
    // Not saved: the choice holds until the page is reloaded.
  }
}

export function setPreference<K extends keyof Preferences>(key: K, value: Preferences[K]): void {
  current.update((now) => (now[key] === value ? now : { ...now, [key]: value }));
  save();
}

/** Several preferences at once: one change for those who follow them. */
export function setPreferences(changes: Partial<Preferences>): void {
  current.update((now) => ({ ...now, ...changes }));
  save();
}

/**
 * Back to the defaults, except the language and the sidebar (shown or
 * hidden, its width), which are a person's habits more than a look.
 */
export function resetPreferences(): void {
  current.update((now) => ({
    ...defaultPreferences,
    language: now.language,
    sidebarCollapsed: now.sidebarCollapsed,
    sidebarWidth: now.sidebarWidth,
  }));
  save();
}
