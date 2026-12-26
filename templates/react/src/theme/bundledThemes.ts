// The themes the template brings with it (`BUNDLED_THEMES`): whole palettes,
// fixed in the code, listed after the built-in theme (index.css). Taken from
// Decurion (packages/contracts/src/bundledThemes.ts), without the terminal's
// colours.
//
// Each is a port of a free theme (MIT, THIRD_PARTY_NOTICES.md), its colours
// as its authors publish them. Ayu Light and Ayu Dark are written whole; the
// others are written short (`BundledSpec`: the canvas, the panels, the text,
// the accent, the status and chart colours) and completed by `bundledPalette`,
// which moves a text, a status colour, the accent or the edge of a field in
// lightness only, and only where it would not read (contrast 4.5 at least on
// every surface) or be seen (3, for the edge).
//
// To add a theme: one more `BundledSpec` in `SPECS`, or a whole palette made
// by `derivePalette` (palette.ts) from a canvas and an accent.
import { contrastRatio, foregroundOn, mix, parseHex, readableOn, type Rgb, toHex } from "./color.ts";

import { fieldEdge, type Theme, type ThemeAppearance, type ThemePalette } from "./palette.ts";

/** Aimed a little above MIN_TEXT_CONTRAST, so that rounding to hex keeps it. */
const AIMED = 4.6;

const WHITE: Rgb = { r: 255, g: 255, b: 255 };

const rgb = (color: string): Rgb => {
  const parsed = parseHex(color);
  if (parsed === undefined) throw new Error(`Not a colour: ${color}`);
  return parsed;
};

/** A theme written short: what its authors publish, before `bundledPalette` completes it. */
interface BundledSpec {
  readonly id: string;
  readonly name: string;
  readonly appearance: ThemeAppearance;
  /** The editor's background: the page's canvas. */
  readonly bg: string;
  /** The side panels: the sidebar. */
  readonly panel: string;
  readonly fg: string;
  /** The text of less weight (comments, hints). */
  readonly muted: string;
  readonly line: string;
  /** The theme's own accent: buttons, focus. */
  readonly accent: string;
  readonly red: string;
  readonly orange: string;
  readonly green: string;
  /** Blue, orange, green, yellow, red, cyan, purple: the usage chart's series. */
  readonly chart: readonly [string, string, string, string, string, string, string];
  /** Cards and popovers, when the theme names them; else stepped from the canvas. */
  readonly card?: string;
  readonly popover?: string;
}

/** A whole palette from a short one: surfaces stepped toward the text, texts made readable. */
function bundledPalette(spec: BundledSpec): ThemePalette {
  const dark = spec.appearance === "dark";
  const bg = rgb(spec.bg);
  const fgGiven = rgb(spec.fg);
  let card: Rgb;
  if (spec.card !== undefined) card = rgb(spec.card);
  else card = dark ? mix(bg, fgGiven, 0.035) : mix(bg, WHITE, 0.6);
  let popover: Rgb;
  if (spec.popover !== undefined) popover = rgb(spec.popover);
  else popover = dark ? mix(bg, fgGiven, 0.06) : card;
  const secondary = mix(bg, fgGiven, dark ? 0.08 : 0.06);
  const muted = mix(bg, fgGiven, dark ? 0.055 : 0.04);
  const accentSurface = mix(bg, fgGiven, dark ? 0.11 : 0.085);
  const sidebar = rgb(spec.panel);
  const sidebarAccent = mix(sidebar, fgGiven, dark ? 0.1 : 0.08);
  const surfaces = [bg, card, popover, secondary, muted, accentSurface, sidebar, sidebarAccent];
  // Every surface has the canvas's polarity: moving away from one moves away from all.
  const readable = (color: Rgb) => surfaces.reduce((moved, surface) => readableOn(moved, surface, AIMED), color);
  const fg = readable(fgGiven);
  const mutedFg = readable(rgb(spec.muted));
  const status = (color: string) => toHex(readableOn(rgb(color), bg, AIMED));

  const accent = rgb(spec.accent);
  const onAccent = contrastRatio(accent, bg) >= AIMED ? bg : foregroundOn(accent);
  const primary = contrastRatio(accent, onAccent) >= AIMED ? accent : readableOn(accent, onAccent, AIMED);
  const line = rgb(spec.line);

  return {
    background: toHex(bg),
    foreground: toHex(fg),
    card: toHex(card),
    cardForeground: toHex(fg),
    popover: toHex(popover),
    popoverForeground: toHex(fg),
    primary: toHex(primary),
    primaryForeground: toHex(onAccent),
    secondary: toHex(secondary),
    secondaryForeground: toHex(fg),
    muted: toHex(muted),
    mutedForeground: toHex(mutedFg),
    accent: toHex(accentSurface),
    accentForeground: toHex(fg),
    destructive: status(spec.red),
    warning: status(spec.orange),
    success: status(spec.green),
    border: toHex(line),
    input: toHex(fieldEdge(mix(line, fgGiven, 0.12), [bg, card, popover, muted, sidebar])),
    ring: toHex(primary),
    sidebar: toHex(sidebar),
    sidebarForeground: toHex(fg),
    sidebarAccent: toHex(sidebarAccent),
    sidebarAccentForeground: toHex(fg),
    sidebarBorder: toHex(line),
    chart1: spec.chart[0],
    chart2: spec.chart[1],
    chart3: spec.chart[2],
    chart4: spec.chart[3],
    chart5: spec.chart[4],
    chart6: spec.chart[5],
    chart7: spec.chart[6],
  };
}

const AYU_LIGHT: ThemePalette = {
  background: "#fcfcfc",
  foreground: "#5c6166",
  card: "#ffffff",
  cardForeground: "#5c6166",
  popover: "#ffffff",
  popoverForeground: "#5c6166",
  primary: "#ffaa33",
  primaryForeground: "#3d2400",
  secondary: "#eff1f3",
  secondaryForeground: "#4f5459",
  muted: "#f3f4f5",
  mutedForeground: "#676d74",
  accent: "#ebeef0",
  accentForeground: "#4f5459",
  destructive: "#d23c3c",
  warning: "#a85a0c",
  success: "#3f7a18",
  border: "#e1e4e8",
  input: "#888b8f",
  ring: "#ffaa33",
  sidebar: "#f8f9fa",
  sidebarForeground: "#5c6166",
  sidebarAccent: "#e7eaed",
  sidebarAccentForeground: "#4f5459",
  sidebarBorder: "#e1e4e8",
  chart1: "#399ee6",
  chart2: "#fa8d3e",
  chart3: "#86b300",
  chart4: "#f2ae49",
  chart5: "#f07171",
  chart6: "#4cbf99",
  chart7: "#a37acc",
};

const AYU_DARK: ThemePalette = {
  background: "#0d1017",
  foreground: "#bfbdb6",
  card: "#0f131a",
  cardForeground: "#bfbdb6",
  popover: "#141821",
  popoverForeground: "#bfbdb6",
  primary: "#e6b450",
  primaryForeground: "#0d1017",
  secondary: "#1a1f29",
  secondaryForeground: "#bfbdb6",
  muted: "#151a22",
  mutedForeground: "#8a8986",
  accent: "#1c212b",
  accentForeground: "#bfbdb6",
  destructive: "#f26d78",
  warning: "#ff8f40",
  success: "#7fd962",
  border: "#1e232d",
  input: "#606874",
  ring: "#e6b450",
  sidebar: "#0b0e14",
  sidebarForeground: "#bfbdb6",
  sidebarAccent: "#171b24",
  sidebarAccentForeground: "#bfbdb6",
  sidebarBorder: "#1b1f29",
  chart1: "#59c2ff",
  chart2: "#ff8f40",
  chart3: "#aad94c",
  chart4: "#e6b450",
  chart5: "#f07178",
  chart6: "#95e6cb",
  chart7: "#d2a6ff",
};

const SPECS: ReadonlyArray<BundledSpec> = [
  // Ayu (ayu-theme/ayu-colors)
  {
    id: "ayu-mirage",
    name: "Ayu Mirage",
    appearance: "dark",
    bg: "#242936",
    panel: "#1f2430",
    fg: "#cccac2",
    muted: "#8a9199",
    line: "#171b24",
    accent: "#ffcc66",
    red: "#ff6666",
    orange: "#ffa659",
    green: "#87d96c",
    chart: ["#73d0ff", "#ffa659", "#d5ff80", "#ffcc66", "#f28779", "#95e6cb", "#dfbfff"],
  },
  // Catppuccin (catppuccin/vscode)
  {
    id: "catppuccin-latte",
    name: "Catppuccin Latte",
    appearance: "light",
    bg: "#eff1f5",
    panel: "#e6e9ef",
    fg: "#4c4f69",
    muted: "#6c6f85",
    line: "#ccd0da",
    accent: "#8839ef",
    red: "#d20f39",
    orange: "#fe640b",
    green: "#40a02b",
    chart: ["#1e66f5", "#fe640b", "#40a02b", "#df8e1d", "#d20f39", "#179299", "#8839ef"],
  },
  {
    id: "catppuccin-frappe",
    name: "Catppuccin Frappé",
    appearance: "dark",
    bg: "#303446",
    panel: "#292c3c",
    fg: "#c6d0f5",
    muted: "#a5adce",
    line: "#414559",
    accent: "#ca9ee6",
    red: "#e78284",
    orange: "#ef9f76",
    green: "#a6d189",
    chart: ["#8caaee", "#ef9f76", "#a6d189", "#e5c890", "#e78284", "#81c8be", "#ca9ee6"],
  },
  {
    id: "catppuccin-macchiato",
    name: "Catppuccin Macchiato",
    appearance: "dark",
    bg: "#24273a",
    panel: "#1e2030",
    fg: "#cad3f5",
    muted: "#a5adcb",
    line: "#363a4f",
    accent: "#c6a0f6",
    red: "#ed8796",
    orange: "#f5a97f",
    green: "#a6da95",
    chart: ["#8aadf4", "#f5a97f", "#a6da95", "#eed49f", "#ed8796", "#8bd5ca", "#c6a0f6"],
  },
  {
    id: "catppuccin-mocha",
    name: "Catppuccin Mocha",
    appearance: "dark",
    bg: "#1e1e2e",
    panel: "#181825",
    fg: "#cdd6f4",
    muted: "#a6adc8",
    line: "#313244",
    accent: "#cba6f7",
    red: "#f38ba8",
    orange: "#fab387",
    green: "#a6e3a1",
    chart: ["#89b4fa", "#fab387", "#a6e3a1", "#f9e2af", "#f38ba8", "#94e2d5", "#cba6f7"],
  },
  // Solarized (altercation/solarized, through microsoft/vscode)
  {
    id: "solarized-light",
    name: "Solarized Light",
    appearance: "light",
    bg: "#fdf6e3",
    panel: "#eee8d5",
    fg: "#586e75",
    muted: "#657b83",
    line: "#e3dcc6",
    accent: "#268bd2",
    red: "#dc322f",
    orange: "#cb4b16",
    green: "#859900",
    chart: ["#268bd2", "#cb4b16", "#859900", "#b58900", "#dc322f", "#2aa198", "#6c71c4"],
  },
  {
    id: "solarized-dark",
    name: "Solarized Dark",
    appearance: "dark",
    bg: "#002b36",
    panel: "#00212b",
    fg: "#93a1a1",
    muted: "#839496",
    line: "#073642",
    accent: "#268bd2",
    red: "#dc322f",
    orange: "#cb4b16",
    green: "#859900",
    chart: ["#268bd2", "#cb4b16", "#859900", "#b58900", "#dc322f", "#2aa198", "#6c71c4"],
  },
  // GitHub (primer/github-vscode-theme)
  {
    id: "github-light",
    name: "GitHub Light",
    appearance: "light",
    bg: "#ffffff",
    panel: "#f6f8fa",
    fg: "#1f2328",
    muted: "#59636e",
    line: "#d1d9e0",
    accent: "#0969da",
    red: "#d1242f",
    orange: "#bc4c00",
    green: "#1a7f37",
    chart: ["#0969da", "#bc4c00", "#1a7f37", "#9a6700", "#cf222e", "#1b7c83", "#8250df"],
  },
  {
    id: "github-dark",
    name: "GitHub Dark",
    appearance: "dark",
    bg: "#0d1117",
    panel: "#010409",
    fg: "#f0f6fc",
    muted: "#9198a1",
    line: "#3d444d",
    accent: "#4493f8",
    red: "#f85149",
    orange: "#db6d28",
    green: "#3fb950",
    chart: ["#4493f8", "#db6d28", "#3fb950", "#d29922", "#f85149", "#39c5cf", "#ab7df8"],
    card: "#151b23",
  },
  // One (atom/one-light-syntax, atom/one-dark-syntax)
  {
    id: "one-light",
    name: "One Light",
    appearance: "light",
    bg: "#fafafa",
    panel: "#eaeaeb",
    fg: "#383a42",
    muted: "#696c77",
    line: "#dbdbdc",
    accent: "#4078f2",
    red: "#e45649",
    orange: "#986801",
    green: "#50a14f",
    chart: ["#4078f2", "#986801", "#50a14f", "#c18401", "#e45649", "#0184bc", "#a626a4"],
  },
  {
    id: "one-dark",
    name: "One Dark",
    appearance: "dark",
    bg: "#282c34",
    panel: "#21252b",
    fg: "#abb2bf",
    muted: "#7f848e",
    line: "#181a1f",
    accent: "#61afef",
    red: "#e06c75",
    orange: "#d19a66",
    green: "#98c379",
    chart: ["#61afef", "#d19a66", "#98c379", "#e5c07b", "#e06c75", "#56b6c2", "#c678dd"],
  },
  // Gruvbox (morhetz/gruvbox, through jdinhify/vscode-theme-gruvbox)
  {
    id: "gruvbox-light",
    name: "Gruvbox Light",
    appearance: "light",
    bg: "#fbf1c7",
    panel: "#f2e5bc",
    fg: "#3c3836",
    muted: "#7c6f64",
    line: "#d5c4a1",
    accent: "#b57614",
    red: "#9d0006",
    orange: "#af3a03",
    green: "#79740e",
    chart: ["#076678", "#af3a03", "#79740e", "#b57614", "#9d0006", "#427b58", "#8f3f71"],
  },
  {
    id: "gruvbox-dark",
    name: "Gruvbox Dark",
    appearance: "dark",
    bg: "#282828",
    panel: "#1d2021",
    fg: "#ebdbb2",
    muted: "#a89984",
    line: "#3c3836",
    accent: "#fabd2f",
    red: "#fb4934",
    orange: "#fe8019",
    green: "#b8bb26",
    chart: ["#83a598", "#fe8019", "#b8bb26", "#fabd2f", "#fb4934", "#8ec07c", "#d3869b"],
  },
  // Rosé Pine (rose-pine/vscode)
  {
    id: "rose-pine-dawn",
    name: "Rosé Pine Dawn",
    appearance: "light",
    bg: "#faf4ed",
    panel: "#f2e9e1",
    fg: "#575279",
    muted: "#797593",
    line: "#dfdad9",
    accent: "#907aa9",
    red: "#b4637a",
    orange: "#ea9d34",
    green: "#286983",
    chart: ["#56949f", "#d7827e", "#286983", "#ea9d34", "#b4637a", "#56949f", "#907aa9"],
    card: "#fffaf3",
  },
  {
    id: "rose-pine",
    name: "Rosé Pine",
    appearance: "dark",
    bg: "#191724",
    panel: "#16141f",
    fg: "#e0def4",
    muted: "#908caa",
    line: "#26233a",
    accent: "#c4a7e7",
    red: "#eb6f92",
    orange: "#f6c177",
    green: "#9ccfd8",
    chart: ["#9ccfd8", "#ebbcba", "#31748f", "#f6c177", "#eb6f92", "#9ccfd8", "#c4a7e7"],
    card: "#1f1d2e",
    popover: "#26233a",
  },
  {
    id: "rose-pine-moon",
    name: "Rosé Pine Moon",
    appearance: "dark",
    bg: "#232136",
    panel: "#1f1d30",
    fg: "#e0def4",
    muted: "#908caa",
    line: "#393552",
    accent: "#c4a7e7",
    red: "#eb6f92",
    orange: "#f6c177",
    green: "#9ccfd8",
    chart: ["#9ccfd8", "#ea9a97", "#3e8fb0", "#f6c177", "#eb6f92", "#9ccfd8", "#c4a7e7"],
    card: "#2a273f",
    popover: "#393552",
  },
  // Tokyo Night (enkia/tokyo-night-vscode-theme)
  {
    id: "tokyo-night-light",
    name: "Tokyo Night Light",
    appearance: "light",
    bg: "#e6e7ed",
    panel: "#d6d8df",
    fg: "#343b58",
    muted: "#6c6e75",
    line: "#c1c2c7",
    accent: "#2959aa",
    red: "#8c4351",
    orange: "#965027",
    green: "#385f0d",
    chart: ["#2959aa", "#965027", "#385f0d", "#8f5e15", "#8c4351", "#0f4b6e", "#5a3e8e"],
  },
  {
    id: "tokyo-night",
    name: "Tokyo Night",
    appearance: "dark",
    bg: "#1a1b26",
    panel: "#16161e",
    fg: "#a9b1d6",
    muted: "#787c99",
    line: "#292e42",
    accent: "#7aa2f7",
    red: "#f7768e",
    orange: "#ff9e64",
    green: "#9ece6a",
    chart: ["#7aa2f7", "#ff9e64", "#9ece6a", "#e0af68", "#f7768e", "#7dcfff", "#bb9af7"],
  },
  {
    id: "tokyo-night-storm",
    name: "Tokyo Night Storm",
    appearance: "dark",
    bg: "#24283b",
    panel: "#1f2335",
    fg: "#a9b1d6",
    muted: "#787c99",
    line: "#2f344d",
    accent: "#7aa2f7",
    red: "#f7768e",
    orange: "#ff9e64",
    green: "#9ece6a",
    chart: ["#7aa2f7", "#ff9e64", "#9ece6a", "#e0af68", "#f7768e", "#7dcfff", "#bb9af7"],
  },
  // Everforest (sainnhe/everforest), medium contrast
  {
    id: "everforest-light",
    name: "Everforest Light",
    appearance: "light",
    bg: "#fdf6e3",
    panel: "#efebd4",
    fg: "#5c6a72",
    muted: "#829181",
    line: "#e6e2cc",
    accent: "#8da101",
    red: "#f85552",
    orange: "#f57d26",
    green: "#8da101",
    chart: ["#3a94c5", "#f57d26", "#8da101", "#dfa000", "#f85552", "#35a77c", "#df69ba"],
  },
  {
    id: "everforest-dark",
    name: "Everforest Dark",
    appearance: "dark",
    bg: "#2d353b",
    panel: "#232a2e",
    fg: "#d3c6aa",
    muted: "#9da9a0",
    line: "#3d484d",
    accent: "#a7c080",
    red: "#e67e80",
    orange: "#e69875",
    green: "#a7c080",
    chart: ["#7fbbb3", "#e69875", "#a7c080", "#dbbc7f", "#e67e80", "#83c092", "#d699b6"],
  },
  // Dracula (dracula/visual-studio-code)
  {
    id: "dracula",
    name: "Dracula",
    appearance: "dark",
    bg: "#282a36",
    panel: "#21222c",
    fg: "#f8f8f2",
    muted: "#6272a4",
    line: "#191a21",
    accent: "#bd93f9",
    red: "#ff5555",
    orange: "#ffb86c",
    green: "#50fa7b",
    chart: ["#8be9fd", "#ffb86c", "#50fa7b", "#f1fa8c", "#ff5555", "#8be9fd", "#bd93f9"],
  },
  // Nord (nordtheme/visual-studio-code)
  {
    id: "nord",
    name: "Nord",
    appearance: "dark",
    bg: "#2e3440",
    panel: "#272c36",
    fg: "#d8dee9",
    muted: "#9aa3b5",
    line: "#3b4252",
    accent: "#88c0d0",
    red: "#bf616a",
    orange: "#d08770",
    green: "#a3be8c",
    chart: ["#81a1c1", "#d08770", "#a3be8c", "#ebcb8b", "#bf616a", "#8fbcbb", "#b48ead"],
  },
  // Monokai (microsoft/vscode, after Wimer Hazenberg's Monokai)
  {
    id: "monokai",
    name: "Monokai",
    appearance: "dark",
    bg: "#272822",
    panel: "#1e1f1c",
    fg: "#f8f8f2",
    muted: "#75715e",
    line: "#414339",
    accent: "#fd971f",
    red: "#f92672",
    orange: "#e6db74",
    green: "#a6e22e",
    chart: ["#66d9ef", "#fd971f", "#a6e22e", "#e6db74", "#f92672", "#a1efe4", "#ae81ff"],
  },
  // Kanagawa (rebelot/kanagawa.nvim, through metapho-re/kanagawa-vscode-theme)
  {
    id: "kanagawa-lotus",
    name: "Kanagawa Lotus",
    appearance: "light",
    bg: "#f2ecbc",
    panel: "#e5ddb0",
    fg: "#545464",
    muted: "#8a8980",
    line: "#dcd5ac",
    accent: "#4d699b",
    red: "#c84053",
    orange: "#cc6d00",
    green: "#6f894e",
    chart: ["#4d699b", "#cc6d00", "#6f894e", "#77713f", "#c84053", "#597b75", "#624c83"],
  },
  {
    id: "kanagawa-wave",
    name: "Kanagawa Wave",
    appearance: "dark",
    bg: "#1f1f28",
    panel: "#16161d",
    fg: "#dcd7ba",
    muted: "#727169",
    line: "#2a2a37",
    accent: "#7e9cd8",
    red: "#e46876",
    orange: "#ffa066",
    green: "#98bb6c",
    chart: ["#7e9cd8", "#ffa066", "#98bb6c", "#e6c384", "#e46876", "#7aa89f", "#957fb8"],
  },
  {
    id: "kanagawa-dragon",
    name: "Kanagawa Dragon",
    appearance: "dark",
    bg: "#181616",
    panel: "#0d0c0c",
    fg: "#c5c9c5",
    muted: "#a6a69c",
    line: "#282727",
    accent: "#8ba4b0",
    red: "#c4746e",
    orange: "#b6927b",
    green: "#87a987",
    chart: ["#8ba4b0", "#b6927b", "#87a987", "#c4b28a", "#c4746e", "#8ea4a2", "#a292a3"],
  },
  // Night Owl (sdras/night-owl-vscode-theme)
  {
    id: "light-owl",
    name: "Light Owl",
    appearance: "light",
    bg: "#fbfbfb",
    panel: "#f0f0f0",
    fg: "#403f53",
    muted: "#90a7b2",
    line: "#d9d9d9",
    accent: "#4876d6",
    red: "#de3d3b",
    orange: "#c96765",
    green: "#08916a",
    chart: ["#4876d6", "#c96765", "#08916a", "#daaa01", "#de3d3b", "#2aa298", "#994cc3"],
  },
  {
    id: "night-owl",
    name: "Night Owl",
    appearance: "dark",
    bg: "#011627",
    panel: "#01111d",
    fg: "#d6deeb",
    muted: "#5f7e97",
    line: "#122d42",
    accent: "#82aaff",
    red: "#ef5350",
    orange: "#f78c6c",
    green: "#addb67",
    chart: ["#82aaff", "#f78c6c", "#addb67", "#ecc48d", "#ef5350", "#7fdbca", "#c792ea"],
  },
];

const bundled = (id: string, name: string, appearance: ThemeAppearance, colors: ThemePalette): Theme => ({
  id,
  name,
  appearance,
  bundled: true,
  colors,
});

/** The bundled themes: Ayu first, then by family. */
export const BUNDLED_THEMES: ReadonlyArray<Theme> = [
  bundled("ayu-light", "Ayu Light", "light", AYU_LIGHT),
  bundled("ayu-dark", "Ayu Dark", "dark", AYU_DARK),
  ...SPECS.map((spec) => bundled(spec.id, spec.name, spec.appearance, bundledPalette(spec))),
];
