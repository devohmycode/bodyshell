// The look of the page: light or dark (`.dark` on <html>), from the
// preference or from the system while it is "system"; and the theme of that
// appearance, the built-in one (index.css) or a bundled one, chosen for light
// and for dark in this browser. A theme's colours go on <html> as the CSS
// variables of index.css. Nothing reloads.
//
// index.html applies the appearance and the colours kept here from last time
// before the first paint; this keeps them up to date afterwards.
import { hasMaterials } from "../desktop.ts";
import { followMotion } from "../motion.ts";
import { type Mode, type Preferences, preferences, TINT, type WindowMaterial } from "../preferences.ts";
import { BUNDLED_THEMES } from "./bundledThemes.ts";
import { followSurfaceLimit, surfaceLimit } from "../surfaceLimit.ts";
// @bodyshell:if styles
import { observable } from "../store.ts";
import { componentStyleSheet } from "./componentStyleSheet.ts";
import { surfacePainter } from "../surfaceEffects.ts";
// @bodyshell:end
import {
  BUILTIN_PALETTES,
  paletteOf,
  type Theme,
  THEME_COLOR,
  THEME_ROLES,
  THEME_VARIABLES,
  type ThemeAppearance,
  type ThemePalette,
} from "./palette.ts";

// @bodyshell:if styles
export const adjustedOpacity = observable<number | null>(null);
// @bodyshell:end

/** Where the colours of the themes chosen are kept for index.html's script. */
export const THEME_CACHE_KEY = "bodyshell-react.theme";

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

const isDark = (mode: Mode, systemDark: boolean): boolean => mode === "dark" || (mode === "system" && systemDark);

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
  readonly background: string;
  readonly foreground: string;
  /** The material behind the page, when the window draws one (`data-material`). */
  readonly material: WindowMaterial;
}

let shownBackground: string | undefined;

/**
 * The theme's own tint under a material: its background (`#rrggbb`) at the
 * opacity index.css gives it, as `#rrggbbaa`; what the tint picker starts from.
 */
export const themeTint = (): string => `${shownBackground ?? BUILTIN_PALETTES.dark.background}a6`;

/** Opaque `#rrggbb` for the window: an alpha or a short form gives the built-in colour. */
const opaque = (color: string | undefined, fallback: string) =>
  color !== undefined && /^#[0-9a-fA-F]{6}$/.test(color) ? color : fallback;

/**
 * Follows the preferences and the system's appearance until the page closes;
 * `onChange` hears each change of the look.
 */
export function followTheme(onChange?: (look: Look) => void): void {
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  const paintTheme = followMotion();
  const root = document.documentElement;
  // @bodyshell:if styles
  const applyStyles = componentStyleSheet(root);
  const paintSurfaces = surfacePainter(root);
  // @bodyshell:end
  let current: string | undefined;
  // The mode and the theme shown: when either changes, the page fades from one to the other.
  let shown: string | undefined;
  const paintAll = () => {
    const prefs = preferences.get();
    const dark = isDark(prefs.mode, media.matches);
    const appearance: ThemeAppearance = dark ? "dark" : "light";
    root.classList.toggle("dark", dark);
    root.dataset["font"] = prefs.font;
    // The stylesheet draws the frost of the prompt input (promptFrost.css).
    const enabled = prefs.effectsEnabled && !surfaceLimit();
    root.toggleAttribute("data-prompt-frost", enabled && prefs.promptFrost);
    // Only a window that draws the material lets the page show it through.
    const material = enabled && hasMaterials() ? prefs.windowMaterial : "none";
    if (material === "none") delete root.dataset["material"];
    else root.dataset["material"] = material;
    // One tint over the whole window, the user's, else the theme's background (index.css).
    if (prefs.windowTint !== null && TINT.test(prefs.windowTint)) {
      root.style.setProperty("--window-tint", prefs.windowTint);
    } else root.style.removeProperty("--window-tint");
    const palette = chosenPalette(prefs, appearance);
    const painted = palette === undefined ? undefined : paintedOf(palette);
    paint(root, painted);
    // @bodyshell:if styles
    const id = chosenFor(prefs, appearance);
    const adjustment = paintSurfaces(prefs.surfaceEffects, prefs.effectsEnabled, appearance + "/" + id);
    adjustedOpacity.update(() => adjustment);
    const theme = palette && THEMES.find((candidate) => candidate.id === id);
    applyStyles({ theme: theme?.componentStyles ?? {}, preferences: prefs.componentStyles }, appearance + "/" + id);
    // @bodyshell:end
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
      material,
    };
    shownBackground = look.background;
    const key = JSON.stringify(look);
    if (key !== current) onChange?.(look);
    current = key;
  };
  const apply = () => {
    const prefs = preferences.get();
    const dark = isDark(prefs.mode, media.matches);
    const now = JSON.stringify([dark, chosenFor(prefs, dark ? "dark" : "light")]);
    const changed = shown !== undefined && shown !== now;
    shown = now;
    paintTheme(prefs.motion, changed, paintAll);
  };
  apply();
  media.addEventListener("change", apply);
  preferences.subscribe(apply);
  followSurfaceLimit(paintAll);
}
