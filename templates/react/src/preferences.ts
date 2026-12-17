// What this browser remembers for its user: the language, the mode, the themes, the font,
// the window's material and the sidebar. Kept in localStorage, which may be
// missing or refuse writes (a private window, blocked site data): the
// defaults apply then. index.html reads the same key before the first paint.
import { isLanguage, type LanguageChoice } from "./i18n/languages.ts";
import { type MotionMode, readMotion } from "./motion.ts";
import { readSidebarWidth, SIDEBAR_DEFAULT_WIDTH } from "./sidebarWidth.ts";
import { observable } from "./store.ts";
import { defaultVisualEffects, readVisualEffects, type VisualEffects } from "./visualEffects.ts";
// @bodyshell:if styles
import { readStylePreferences, type StylePreferences } from "./theme/componentStyles.ts";
import { readSurfaceEffects, type SurfaceEffects } from "./surfaceEffects.ts";
// @bodyshell:end

/** Light, dark, or the system's appearance. */
export const modes = ["system", "light", "dark"] as const;
export type Mode = (typeof modes)[number];

/** The interface's font: Atkinson Hyperlegible (index.css), or the system's. */
export const fonts = ["atkinson", "system"] as const;
export type Font = (typeof fonts)[number];

/** What the desktop window draws behind the page, on Windows 11: nothing, Mica or Acrylic. */
export const windowMaterials = ["none", "mica", "acrylic"] as const;
export type WindowMaterial = (typeof windowMaterials)[number];

/** A tint is a colour with its opacity, `#rrggbbaa` (or `#rrggbb`, opaque); anything else is none. */
export const TINT = /^#[0-9a-f]{6}(?:[0-9a-f]{2})?$/i;
const readTint = (value: unknown): string | null =>
  typeof value === "string" && TINT.test(value) ? value.toLowerCase() : null;

/** A theme by id (bundledThemes.ts); null for the built-in one. */
const THEME_ID = /^[a-z0-9][a-z0-9-]{0,47}$/;
const readThemeId = (value: unknown): string | null =>
  typeof value === "string" && THEME_ID.test(value) ? value : null;

export interface Preferences {
  /** The interface's language, or "system" to follow the device (i18n/languages.ts). */
  readonly language: LanguageChoice;
  /** Light, dark, or the system's appearance. */
  readonly mode: Mode;
  readonly motion: MotionMode;
  /** The theme shown in light and the one in dark, by id, or null for the built-in one. */
  readonly lightTheme: string | null;
  readonly darkTheme: string | null;
  // @bodyshell:if styles
  readonly componentStyles: StylePreferences;
  readonly surfaceEffects: SurfaceEffects;
  // @bodyshell:end
  /** The font of the text and of the code (index.css, `data-font` on <html>). */
  readonly font: Font;
  /** In the desktop app on Windows 11, the material behind the page (index.css, `data-material`). */
  readonly windowMaterial: WindowMaterial;
  /**
   * Under the material, the one tint over the whole window (`#rrggbbaa`), or
   * null for the theme's background (index.css, `--window-tint`).
   */
  readonly windowTint: string | null;
  /** The sidebar is hidden on wide screens. */
  readonly sidebarCollapsed: boolean;
  /** The sidebar's width beside the page, in pixels (its edge sets it). */
  readonly sidebarWidth: number;
  /** A faint blurred image over the page (visualEffects.ts). Off by default. */
  readonly visualEffects: VisualEffects;
  readonly effectsEnabled: boolean;
  /** Frost on the prompt input, from its corners (promptFrost.css, `data-prompt-frost`). Off by default. */
  readonly promptFrost: boolean;
}

/** index.html reads this key too, before the first paint. */
export const STORAGE_KEY = "bodyshell-react.preferences";
/** A group of panels keeps its layout under this key, followed by its own name (components/ui/resizable.tsx). */
export const PANELS_KEY = "bodyshell-react.panels";
// @bodyshell:if generate
/** The generation queue keeps its jobs under this key, so that a reload resumes them (components/ui/lib/job-queue.ts). */
export const JOBS_KEY = "bodyshell-react.jobs";
// @bodyshell:end

export const defaultPreferences: Preferences = {
  language: "system",
  mode: "system",
  motion: "system",
  lightTheme: null,
  darkTheme: null,
  // @bodyshell:if styles
  componentStyles: {},
  surfaceEffects: readSurfaceEffects(),
  // @bodyshell:end
  font: "atkinson",
  windowMaterial: "none",
  windowTint: null,
  sidebarCollapsed: false,
  sidebarWidth: SIDEBAR_DEFAULT_WIDTH,
  visualEffects: defaultVisualEffects,
  effectsEnabled: true,
  promptFrost: false,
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
    language: isLanguage(saved["language"]) ? saved["language"] : "system",
    mode: pick(modes, saved["mode"], defaultPreferences.mode),
    motion: readMotion(saved["motion"]),
    lightTheme: readThemeId(saved["lightTheme"]),
    darkTheme: readThemeId(saved["darkTheme"]),
    // @bodyshell:if styles
    componentStyles: readStylePreferences(saved["componentStyles"]),
    surfaceEffects: readSurfaceEffects(saved["surfaceEffects"]),
    // @bodyshell:end
    font: pick(fonts, saved["font"], defaultPreferences.font),
    windowMaterial: pick(windowMaterials, saved["windowMaterial"], defaultPreferences.windowMaterial),
    windowTint: readTint(saved["windowTint"]),
    sidebarCollapsed: saved["sidebarCollapsed"] === true,
    sidebarWidth: readSidebarWidth(saved["sidebarWidth"]),
    visualEffects: readVisualEffects(saved["visualEffects"]),
    effectsEnabled: saved["effectsEnabled"] !== false,
    promptFrost: saved["promptFrost"] === true,
  };
}

function load(): Preferences {
  try {
    return readPreferences(globalThis.localStorage?.getItem(STORAGE_KEY) ?? null);
  } catch {
    return defaultPreferences;
  }
}

const store = observable<Preferences>(load());

/** For useSyncExternalStore. */
export const preferences = { get: store.get, subscribe: store.subscribe };

function save(): void {
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(store.get()));
  } catch {
    // Not saved: the choice holds until the page is reloaded.
  }
}

export function setPreference<K extends keyof Preferences>(key: K, value: Preferences[K]): void {
  store.update((current) => (current[key] === value ? current : { ...current, [key]: value }));
  save();
}

/** Several preferences at once: one change for those who follow them. */
export function setPreferences(changes: Partial<Preferences>): void {
  store.update((current) => ({ ...current, ...changes }));
  save();
}
