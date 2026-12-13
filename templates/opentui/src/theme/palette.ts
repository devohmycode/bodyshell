// The nine colours of the palette, light and dark, turned into what OpenTUI draws at the terminal's colour depth:
// truecolor values, their 256-colour fallbacks, the 16 colours of the terminal, or no colour at all (NO_COLOR),
// where emphasis falls back on bold, underline and reverse video.

import { RGBA, TextAttributes } from '@opentui/core';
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

/**
 * The 16-colour fallback, the same in both themes, as indexes of the terminal's 16 colours: bright black (8), cyan
 * (6), green (2), yellow (3), red (1). undefined keeps the terminal's own background and text.
 */
export const ANSI16: Readonly<Record<ColorName, number | undefined>> = {
  background: undefined,
  surface: undefined,
  text: undefined,
  'text-muted': 8,
  accent: 6,
  success: 2,
  warning: 3,
  danger: 1,
  border: 8,
};

/** The colours that are painted behind text; the others are the colours of text and lines. */
const BACKGROUNDS: readonly ColorName[] = ['background', 'surface'];

export const BOLD = TextAttributes.BOLD;
export const UNDERLINE = TextAttributes.UNDERLINE;
export const INVERSE = TextAttributes.INVERSE;

/** What a text takes to look a certain way: colours as OpenTUI takes them, and attributes (BOLD | UNDERLINE…). */
export interface Look {
  fg?: RGBA | undefined;
  bg?: RGBA | undefined;
  attributes?: number | undefined;
}

export interface Theme {
  mode: Mode;
  depth: ColorDepth;
  /**
   * Each colour as OpenTUI takes it: a 24-bit value in truecolor, an index of the 256 or of the 16 colours, or the
   * terminal's own text or background (its "default" colours) where the palette keeps them.
   */
  color: Readonly<Record<ColorName, RGBA>>;
  /** The selected row of the focused list: background on accent, or reverse video in 16 colours and without colour. */
  selected: Look;
  /** The selected row of a list without the focus: on surface, or bold without colour. */
  selectedIdle: Look;
  /** The current page, a chosen value, a link: accent, or bold without colour. */
  accent: Look;
}

/** The terminal's own background for a colour painted behind text, its own text colour otherwise. */
const own = (name: ColorName): RGBA => (BACKGROUNDS.includes(name) ? RGBA.defaultBackground() : RGBA.defaultForeground());

export function colorsFor(mode: Mode, depth: ColorDepth): Record<ColorName, RGBA> {
  const palette = PALETTES[mode];
  const out = {} as Record<ColorName, RGBA>;
  for (const name of COLOR_NAMES) {
    const hex = palette.colors[name];
    const slot = ANSI16[name];
    out[name] =
      depth === 'truecolor'
        ? RGBA.fromHex(hex)
        : depth === '256'
          ? RGBA.fromIndex(palette.ansi256[name], hex)
          : depth === '16' && slot !== undefined
            ? RGBA.fromIndex(slot)
            : own(name);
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
    // Reverse video is asked for with the terminal's own text and background, both named: with any other colour,
    // OpenTUI swaps the two colours itself as well, and the terminal then shows them as they were.
    selected: rich ? { fg: color.background, bg: color.accent } : { fg: color.text, bg: color.background, attributes: INVERSE },
    selectedIdle: rich ? { fg: color.text, bg: color.surface } : { attributes: BOLD },
    accent: depth === 'none' ? { attributes: BOLD } : { fg: color.accent },
  };
}

/** How a colour is written to the terminal, for tests and messages: "#rrggbb", "index 110" or "default". */
export function describeColor(color: RGBA): string {
  if (color.intent === 'indexed') return `index ${color.slot}`;
  if (color.intent === 'default') return 'default';
  const [r, g, b] = color.toInts();
  return `#${[r, g, b].map((c) => c.toString(16).padStart(2, '0')).join('')}`;
}
