// Themes: the look beyond light and dark. A theme is a palette, one colour
// for each variable of index.css, for its appearance and, when it has one,
// for the other. The built-in theme is the one index.css holds; the others
// are bundledThemes.ts. theme.ts paints the chosen one on <html>.
//
// Taken from Decurion (packages/contracts/src/themes.ts), without its server:
// plain types in place of schemas, and no colours for a terminal.
// @bodyshell:if styles
import type { ComponentStyles } from "./componentStyles.ts";
// @bodyshell:end
import {
  contrastRatio,
  flatten,
  foregroundOn,
  isDarkColor,
  mix,
  oklchToRgb,
  parseHex,
  readableOn,
  type Rgb,
  rgbToOklch,
  softened,
  solveLightness,
  toHex,
} from "./color.ts";

/** The colours of a palette, in the order of index.css. */
export const THEME_ROLES = [
  "background",
  "foreground",
  "card",
  "cardForeground",
  "popover",
  "popoverForeground",
  "primary",
  "primaryForeground",
  "secondary",
  "secondaryForeground",
  "muted",
  "mutedForeground",
  "accent",
  "accentForeground",
  "destructive",
  "warning",
  "success",
  "border",
  "input",
  "ring",
  "sidebar",
  "sidebarForeground",
  "sidebarAccent",
  "sidebarAccentForeground",
  "sidebarBorder",
  "chart1",
  "chart2",
  "chart3",
  "chart4",
  "chart5",
  "chart6",
  "chart7",
] as const;
export type ThemeRole = (typeof THEME_ROLES)[number];

/** `chart1` is `--chart-1`, `cardForeground` is `--card-foreground`. */
const variableOf = (role: string) =>
  `--${role
    .replace(/([A-Z])/g, "-$1")
    .replace(/(\d)/, "-$1")
    .toLowerCase()}`;

/** The CSS variable each colour sets on the page's root. */
export const THEME_VARIABLES: Readonly<Record<ThemeRole, string>> = Object.fromEntries(
  THEME_ROLES.map((role) => [role, variableOf(role)]),
) as Record<ThemeRole, string>;

/** `#rgb`, `#rgba`, `#rrggbb` or `#rrggbbaa`: nothing else reaches a style. */
export const THEME_COLOR = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;

export const THEME_APPEARANCES = ["light", "dark"] as const;
export type ThemeAppearance = (typeof THEME_APPEARANCES)[number];

/** The built-in theme, which index.css holds. */
export const BUILTIN_THEME_ID = "bodyshell";

/** A whole palette: every role, each a hex colour. */
export type ThemePalette = Readonly<Record<ThemeRole, string>>;

/** A theme: whole palettes, ready to apply. */
export interface Theme {
  readonly id: string;
  readonly name: string;
  readonly appearance: ThemeAppearance;
  /** The palette of `appearance`. */
  readonly colors: ThemePalette;
  /** The palette of the other appearance, when the theme has one. */
  readonly variant?: ThemePalette;
  // @bodyshell:if styles
  readonly componentStyles?: ComponentStyles;
  // @bodyshell:end
  /** One of the template's own themes (bundledThemes.ts). */
  readonly bundled?: true;
}

/** The palette a theme gives an appearance; undefined when it has none for it. */
export function paletteOf(
  theme: Pick<Theme, "appearance" | "colors" | "variant">,
  appearance: ThemeAppearance,
): ThemePalette | undefined {
  return theme.appearance === appearance ? theme.colors : theme.variant;
}

/** The appearances a theme covers. */
export const appearancesOf = (theme: Pick<Theme, "appearance" | "variant">): ReadonlyArray<ThemeAppearance> =>
  theme.variant === undefined ? [theme.appearance] : THEME_APPEARANCES;

// --- Palettes ---

/**
 * The built-in palettes: the colours of index.css in hex, for the previews,
 * for the window of the Electron shell, and as the base `derivePalette` completes.
 * Change them together with index.css.
 */
export const BUILTIN_PALETTES: Readonly<Record<ThemeAppearance, ThemePalette>> = {
  light: {
    background: "#fdfdfe",
    foreground: "#0e0f14",
    card: "#ffffff",
    cardForeground: "#0e0f14",
    popover: "#ffffff",
    popoverForeground: "#0e0f14",
    primary: "#425bdd",
    primaryForeground: "#fcfcfc",
    secondary: "#f2f3f5",
    secondaryForeground: "#14161b",
    muted: "#f2f3f5",
    mutedForeground: "#666970",
    accent: "#eff0f3",
    accentForeground: "#14161b",
    destructive: "#e40016",
    warning: "#bb4d00",
    success: "#007a55",
    border: "#e3e4e7",
    input: "#898c94",
    ring: "#425bdd",
    sidebar: "#f6f7f9",
    sidebarForeground: "#0e0f14",
    sidebarAccent: "#e6e8eb",
    sidebarAccentForeground: "#0e0f14",
    sidebarBorder: "#e3e4e7",
    chart1: "#2a78d6",
    chart2: "#eb6834",
    chart3: "#1baf7a",
    chart4: "#eda100",
    chart5: "#e87ba4",
    chart6: "#008300",
    chart7: "#7a5ad1",
  },
  dark: {
    background: "#070709",
    foreground: "#f1f2f4",
    card: "#0e0f12",
    cardForeground: "#f1f2f4",
    popover: "#131416",
    popoverForeground: "#f1f2f4",
    primary: "#5b79f7",
    primaryForeground: "#080b14",
    secondary: "#191a1d",
    secondaryForeground: "#f1f2f4",
    muted: "#17181b",
    mutedForeground: "#96989f",
    accent: "#1c1d20",
    accentForeground: "#f1f2f4",
    destructive: "#ff6568",
    warning: "#f69e00",
    success: "#00b981",
    border: "#ffffff12",
    input: "#ffffff61",
    ring: "#5b79f7",
    sidebar: "#030405",
    sidebarForeground: "#f1f2f4",
    sidebarAccent: "#151619",
    sidebarAccentForeground: "#f1f2f4",
    sidebarBorder: "#ffffff0f",
    chart1: "#3987e5",
    chart2: "#d95926",
    chart3: "#199e70",
    chart4: "#c98500",
    chart5: "#d55181",
    chart6: "#0ca30c",
    chart7: "#9278e6",
  },
};

/** The least contrast of a text on the surfaces it sits on. */
export const MIN_TEXT_CONTRAST = 4.5;
/** The least contrast of a field's edge on the surfaces it sits on. */
export const MIN_EDGE_CONTRAST = 3;
/** What the main text aims at on the background. */
const AIMED_TEXT_CONTRAST = 7;

const rgbOf = (color: string, over: Rgb = { r: 255, g: 255, b: 255 }): Rgb => {
  const parsed = parseHex(color);
  return parsed === undefined ? over : flatten(parsed, over);
};

/**
 * The edge of a field: `color` moved in lightness until it stands out from every surface a field sits on.
 * Aimed a little above MIN_EDGE_CONTRAST, so that rounding to hex keeps it.
 */
export const fieldEdge = (color: Rgb, surfaces: ReadonlyArray<Rgb>): Rgb =>
  surfaces.reduce((edge, surface) => readableOn(edge, surface, MIN_EDGE_CONTRAST + 0.1), color);

/** Whether a canvas is dark: its relative luminance. */
export const isDarkCanvas = (canvas: string): boolean => isDarkColor(rgbOf(canvas));

/**
 * A whole palette from a canvas and an accent: surfaces stepped from the
 * canvas toward the text, tinted with the accent's hue, the accent for the
 * actions, the status colours made readable on the canvas, and a text that
 * reads on every surface. The canvas must suit the appearance (`isDarkCanvas`).
 */
export function derivePalette(appearance: ThemeAppearance, canvasColor: string, accentColor: string): ThemePalette {
  const base = BUILTIN_PALETTES[appearance];
  const canvasRgb = rgbOf(canvasColor);
  const accentRgb = rgbOf(accentColor, canvasRgb);
  const canvas = rgbToOklch(canvasRgb);
  const accent = rgbToOklch(accentRgb);
  const dark = appearance === "dark";
  const hue = accent.C < 0.02 ? canvas.h : accent.h;
  const tint = Math.min(0.03, Math.max(0.004, accent.C * 0.15));
  // Away from the canvas, toward the text.
  const step = dark ? 1 : -1;
  const surface = (delta: number, chroma = tint) =>
    oklchToRgb({ L: Math.min(0.99, Math.max(0.02, canvas.L + step * delta)), C: chroma, h: hue });

  const card = dark ? surface(0.03) : mix(canvasRgb, { r: 255, g: 255, b: 255 }, 0.6);
  const popover = dark ? surface(0.05) : card;
  const secondary = surface(dark ? 0.08 : 0.035);
  const muted = surface(dark ? 0.07 : 0.035);
  const accentSurface = surface(dark ? 0.1 : 0.05, Math.min(0.05, accent.C * 0.3));
  // The sidebar sits a step darker than the canvas in both appearances.
  const sidebar = oklchToRgb({
    L: Math.max(0.02, canvas.L - (dark ? 0.025 : 0.02)),
    C: tint,
    h: hue,
  });
  const sidebarAccent = dark
    ? oklchToRgb({ L: Math.min(0.99, canvas.L + 0.06), C: tint * 1.4, h: hue })
    : surface(0.07, tint * 1.4);
  const surfaces = [canvasRgb, card, popover, secondary, muted, accentSurface, sidebar, sidebarAccent];

  const textBase = { L: dark ? 0.96 : 0.17, C: Math.min(0.02, accent.C * 0.15), h: hue };
  const direction = dark ? "lighter" : "darker";
  let text = solveLightness(textBase, surfaces, AIMED_TEXT_CONTRAST, direction);
  if (Math.min(...surfaces.map((one) => contrastRatio(oklchToRgb(text), one))) < MIN_TEXT_CONTRAST) {
    text = rgbToOklch(foregroundOn(canvasRgb));
  }
  const textRgb = oklchToRgb(text);
  const mutedText = softened(textRgb, canvasRgb, [canvasRgb, card, muted, secondary], 0.6, 4.6);

  // The accent fills buttons: its text is white or black, whichever reads,
  // and the accent itself is moved in lightness until one does.
  const action = readableOn(accentRgb, canvasRgb, 3);
  const actionText = foregroundOn(action);
  const actionReadable =
    contrastRatio(action, actionText) >= MIN_TEXT_CONTRAST ? action : readableOn(action, actionText, MIN_TEXT_CONTRAST);

  const border = surface(dark ? 0.1 : 0.09, Math.min(0.04, accent.C * 0.25));
  const input = fieldEdge(border, [canvasRgb, card, popover, muted, sidebar]);
  const status = (color: string) => toHex(readableOn(rgbOf(color), canvasRgb, MIN_TEXT_CONTRAST));

  return {
    ...base,
    background: toHex(canvasRgb),
    foreground: toHex(textRgb),
    card: toHex(card),
    cardForeground: toHex(textRgb),
    popover: toHex(popover),
    popoverForeground: toHex(textRgb),
    primary: toHex(actionReadable),
    primaryForeground: toHex(foregroundOn(actionReadable)),
    secondary: toHex(secondary),
    secondaryForeground: toHex(textRgb),
    muted: toHex(muted),
    mutedForeground: toHex(mutedText),
    accent: toHex(accentSurface),
    accentForeground: toHex(textRgb),
    destructive: status(base.destructive),
    warning: status(base.warning),
    success: status(base.success),
    border: toHex(border),
    input: toHex(input),
    ring: toHex(actionReadable),
    sidebar: toHex(sidebar),
    sidebarForeground: toHex(textRgb),
    sidebarAccent: toHex(sidebarAccent),
    sidebarAccentForeground: toHex(textRgb),
    sidebarBorder: toHex(border),
  };
}
