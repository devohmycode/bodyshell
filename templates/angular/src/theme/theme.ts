// The look of the page: light or dark (`.dark` on <html>), from the
// preference or from the system while it is "system"; and the theme of that
// appearance, the built-in one (components/ui/theme.css) or a bundled one, chosen for light
// and for dark in this browser. A theme's colours go on <html> as the CSS
// variables of components/ui/theme.css. Nothing reloads.
//
// index.html applies the appearance and the colours kept here from last time
// before the first paint; this keeps them up to date afterwards.
import { effect, signal } from "@angular/core";

import { STORAGE_PREFIX } from "../app";
import { paintInteractions } from "../interactions";
import { type Mode, type Preferences, preferences } from "../preferences";
import { BUNDLED_THEMES } from "./bundled-themes";
import {
  BUILTIN_PALETTES,
  paletteOf,
  type Theme,
  THEME_COLOR,
  THEME_ROLES,
  THEME_VARIABLES,
  type ThemeAppearance,
  type ThemePalette,
} from "./palette";

/** Where the colours of the themes chosen are kept for index.html's script. */
export const THEME_CACHE_KEY = `${STORAGE_PREFIX}.theme`;

/** The themes a user may choose besides the built-in one. */
export const THEMES: ReadonlyArray<Theme> = BUNDLED_THEMES;

/** The colours of a theme as index.html applies them: CSS variable to colour. */
type Painted = Readonly<Record<string, string>>;
type Cache = Partial<Record<ThemeAppearance, Painted>>;

function writeCache(cache: Cache): void {
  try {
    globalThis.localStorage?.setItem(THEME_CACHE_KEY, JSON.stringify(cache));
  } catch {
    // Not kept: the next load paints the built-in theme first.
  }
}

const paintedOf = (palette: ThemePalette): Painted =>
  Object.fromEntries(THEME_ROLES.map((role) => [THEME_VARIABLES[role], palette[role]]));

const isDark = (mode: Mode, systemDark: boolean): boolean =>
  mode === "dark" || (mode === "system" && systemDark);

/** The theme id chosen for an appearance; null for the built-in one. */
const chosenFor = (prefs: Preferences, appearance: ThemeAppearance): string | null =>
  appearance === "dark" ? prefs.darkTheme : prefs.lightTheme;

/** The palette of the theme chosen for an appearance; undefined for the built-in one. */
function chosenPalette(prefs: Preferences, appearance: ThemeAppearance): ThemePalette | undefined {
  const id = chosenFor(prefs, appearance);
  const theme = id === null ? undefined : THEMES.find((candidate) => candidate.id === id);
  return theme === undefined ? undefined : paletteOf(theme, appearance);
}

/** The palette shown for an appearance: the theme's, else the built-in one. */
export const shownPalette = (prefs: Preferences, appearance: ThemeAppearance): ThemePalette =>
  chosenPalette(prefs, appearance) ?? BUILTIN_PALETTES[appearance];

/** A theme's name by id; undefined for the built-in one. */
export const themeName = (id: string | null): string | undefined =>
  id === null ? undefined : THEMES.find((theme) => theme.id === id)?.name;

/** Sets the theme's colours on the root, or takes them away for the built-in one. */
function paint(root: HTMLElement, painted: Painted | undefined): void {
  for (const role of THEME_ROLES) {
    const name = THEME_VARIABLES[role];
    const value = painted?.[name];
    if (value !== undefined && THEME_COLOR.test(value)) root.style.setProperty(name, value);
    else root.style.removeProperty(name);
  }
}

/** What the desktop window takes from the page: its appearance and its colours. */
export interface Look {
  readonly dark: boolean;
  /** Opaque `#rrggbb`. */
  readonly background: string;
  readonly foreground: string;
}

/** Opaque `#rrggbb` for the window: an alpha or a short form gives the built-in colour. */
const opaque = (color: string | undefined, fallback: string) =>
  color !== undefined && /^#[0-9a-fA-F]{6}$/.test(color) ? color : fallback;

/**
 * Follows the preferences and the system's appearance until the page closes;
 * `onChange` hears each change of the look. It sets up an effect, so it is
 * called where Angular can inject: as the app starts (main.ts).
 */
export function followTheme(onChange?: (look: Look) => void): void {
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  const systemDark = signal(media.matches);
  media.addEventListener("change", () => systemDark.set(media.matches));
  const root = document.documentElement;
  let current: string | undefined;
  // The mode and the theme shown: when either changes, the page fades from one to the other.
  let shown: string | undefined;

  const paintAll = (prefs: Preferences, dark: boolean) => {
    const appearance: ThemeAppearance = dark ? "dark" : "light";
    root.classList.toggle("dark", dark);
    root.dataset["font"] = prefs.font;
    const palette = chosenPalette(prefs, appearance);
    const painted = palette === undefined ? undefined : paintedOf(palette);
    paint(root, painted);
    const cache: Cache = {};
    for (const each of ["light", "dark"] as const) {
      const kept = chosenPalette(prefs, each);
      if (kept !== undefined) cache[each] = paintedOf(kept);
    }
    writeCache(cache);
    const builtIn = BUILTIN_PALETTES[appearance];
    const look: Look = {
      dark,
      background: opaque(painted?.["--background"], builtIn.background),
      foreground: opaque(painted?.["--foreground"], builtIn.foreground),
    };
    const key = JSON.stringify(look);
    if (key !== current) onChange?.(look);
    current = key;
  };

  effect(() => {
    const prefs = preferences();
    paintInteractions(prefs.interactions);
    const dark = isDark(prefs.mode, systemDark());
    const now = JSON.stringify([dark, chosenFor(prefs, dark ? "dark" : "light")]);
    const changed = shown !== undefined && shown !== now;
    shown = now;
    if (changed && fades()) {
      // A change that comes while the page still fades cuts that fade short: nothing to report.
      document.startViewTransition(() => paintAll(prefs, dark)).ready.catch(() => undefined);
    } else paintAll(prefs, dark);
  });
}

/**
 * Whether a change of look fades through a view transition: where the
 * browser has them, never under reduced motion nor on a hidden page.
 */
function fades(): boolean {
  return (
    document.documentElement.dataset["motion"] === "full" &&
    typeof document.startViewTransition === "function" &&
    document.visibilityState === "visible" &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}
