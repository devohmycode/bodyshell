// The nine colours of the palette, light and dark, turned into what Ink draws at the terminal's colour depth:
// truecolor values, their 256-colour fallbacks, the 16 colours of the terminal, or no colour at all (NO_COLOR),
// where emphasis falls back on bold, underline and reverse video.

import dark from './dark.json' with { type: 'json' };
import light from './light.json' with { type: 'json' };

/** How many colours the terminal draws: none (NO_COLOR), its 16 colours, 256, or 24-bit ones. */
export type ColorDepth = 'none' | '16' | '256' | 'truecolor';

export type Mode = 'dark' | 'light';

export const COLOR_NAMES = ['background', 'surface', 'text', 'text-muted', 'accent', 'success', 'warning', 'danger', 'border'] as const;
export type ColorName = (typeof COLOR_NAMES)[number];

interface PaletteFile {
  colors: Record<ColorName, string>;
  ansi256: Record<ColorName, number>;
}

export const PALETTES: Readonly<Record<Mode, PaletteFile>> = { light, dark };

/** The 16-colour fallback, the same in both themes; undefined keeps the terminal's own background and text. */
export const ANSI16: Readonly<Record<ColorName, string | undefined>> = {
  background: undefined,
  surface: undefined,
  text: undefined,
  'text-muted': 'gray',
  accent: 'cyan',
  success: 'green',
  warning: 'yellow',
  danger: 'red',
  border: 'gray',
};

/** What a <Text> takes to look a certain way. */
export interface Look {
  color?: string | undefined;
  backgroundColor?: string | undefined;
  bold?: boolean;
  underline?: boolean;
  inverse?: boolean;
}

export interface Theme {
  mode: Mode;
  depth: ColorDepth;
  /** Each colour as Ink takes it: "#rrggbb", "ansi256(n)", a colour name, or undefined for the terminal's own. */
  color: Readonly<Record<ColorName, string | undefined>>;
  /** The selected row of the focused list: background on accent, or reverse video in 16 colours and without colour. */
  selected: Look;
  /** The selected row of a list without the focus: on surface, or bold without colour. */
  selectedIdle: Look;
  /** The current page, a chosen value, a link: accent, or bold without colour. */
  accent: Look;
}

export function colorsFor(mode: Mode, depth: ColorDepth): Record<ColorName, string | undefined> {
  const palette = PALETTES[mode];
  const out = {} as Record<ColorName, string | undefined>;
  for (const name of COLOR_NAMES) {
    out[name] =
      depth === 'truecolor' ? palette.colors[name] : depth === '256' ? `ansi256(${palette.ansi256[name]})` : depth === '16' ? ANSI16[name] : undefined;
  }
  return out;
}

export function makeTheme(mode: Mode, depth: ColorDepth): Theme {
  const color = colorsFor(mode, depth);
  const rich = depth === 'truecolor' || depth === '256';
  return {
    mode,
    depth,
    color,
    selected: rich ? { color: color.background, backgroundColor: color.accent } : { inverse: true },
    selectedIdle: rich ? { color: color.text, backgroundColor: color.surface } : { bold: true },
    accent: depth === 'none' ? { bold: true } : { color: color.accent },
  };
}
