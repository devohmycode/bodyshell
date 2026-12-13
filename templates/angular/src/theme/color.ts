// Colour arithmetic for the themes: hexadecimal colours, their relative
// luminance and contrast (WCAG 2), and OKLCH, where a colour's lightness moves
// without its hue. Pure functions, used to complete a theme's palette
// (palette.ts, bundled-themes.ts). Taken from Decurion (packages/shared/src/color.ts).
//
// The conversions, the gamut mapping and the lightness solver are adapted
// from T3 Code (apps/web/src/themePalette.ts, pingdotgg/t3code, MIT).
// Copyright (c) 2026 T3 Tools Inc.

export interface Rgb {
  readonly r: number;
  readonly g: number;
  readonly b: number;
}

export interface Rgba extends Rgb {
  /** From 0 to 1. */
  readonly a: number;
}

export interface Oklch {
  readonly L: number;
  readonly C: number;
  readonly h: number;
}

const HEX = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;

/** One channel of a hex colour, a digit doubled when written short. */
const expand = (part: string) => Number.parseInt(part.length === 1 ? part + part : part, 16);

/** `#rgb`, `#rgba`, `#rrggbb` or `#rrggbbaa`; undefined for anything else. */
export function parseHex(value: string): Rgba | undefined {
  if (!HEX.test(value)) return undefined;
  const hex = value.slice(1);
  if (hex.length <= 4) {
    return {
      r: expand(hex[0]!),
      g: expand(hex[1]!),
      b: expand(hex[2]!),
      a: hex.length === 4 ? expand(hex[3]!) / 255 : 1,
    };
  }
  return {
    r: Number.parseInt(hex.slice(0, 2), 16),
    g: Number.parseInt(hex.slice(2, 4), 16),
    b: Number.parseInt(hex.slice(4, 6), 16),
    a: hex.length === 8 ? Number.parseInt(hex.slice(6, 8), 16) / 255 : 1,
  };
}

const channel = (value: number) =>
  Math.max(0, Math.min(255, Math.round(value)))
    .toString(16)
    .padStart(2, "0");

/** `#rrggbb`, or `#rrggbbaa` when not opaque. */
export function toHex(color: Rgb & { readonly a?: number }): string {
  const alpha = color.a === undefined || color.a >= 1 ? "" : channel(color.a * 255);
  return `#${channel(color.r)}${channel(color.g)}${channel(color.b)}${alpha}`;
}

/** A translucent colour laid over an opaque one. */
export function flatten(color: Rgba, base: Rgb): Rgb {
  if (color.a >= 1) return color;
  return {
    r: color.r * color.a + base.r * (1 - color.a),
    g: color.g * color.a + base.g * (1 - color.a),
    b: color.b * color.a + base.b * (1 - color.a),
  };
}

export function mix(base: Rgb, other: Rgb, amount: number): Rgb {
  return {
    r: base.r + (other.r - base.r) * amount,
    g: base.g + (other.g - base.g) * amount,
    b: base.b + (other.b - base.b) * amount,
  };
}

/** One sRGB channel, from 0 to 255, as light. */
const linearChannel = (value: number) => {
  const ratio = value / 255;
  return ratio <= 0.03928 ? ratio / 12.92 : ((ratio + 0.055) / 1.055) ** 2.4;
};

export function relativeLuminance(color: Rgb): number {
  const linear = linearChannel;
  return 0.2126 * linear(color.r) + 0.7152 * linear(color.g) + 0.0722 * linear(color.b);
}

/** From 1 to 21. */
export function contrastRatio(first: Rgb, second: Rgb): number {
  const a = relativeLuminance(first);
  const b = relativeLuminance(second);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

/** At this luminance, black and white text have the same contrast. */
export const DARK_LUMINANCE = 0.179;

export const isDarkColor = (color: Rgb): boolean => relativeLuminance(color) < DARK_LUMINANCE;

const toLinear = (value: number) => {
  const c = value / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};

const fromLinear = (value: number) => {
  const c = value <= 0.0031308 ? value * 12.92 : 1.055 * value ** (1 / 2.4) - 0.055;
  return Math.min(1, Math.max(0, c)) * 255;
};

export function rgbToOklch(color: Rgb): Oklch {
  const r = toLinear(color.r);
  const g = toLinear(color.g);
  const b = toLinear(color.b);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const h = (Math.atan2(bb, a) * 180) / Math.PI;
  return { L, C: Math.hypot(a, bb), h: h < 0 ? h + 360 : h };
}

function linearOf({ L, C, h }: Oklch): { r: number; g: number; b: number } {
  const radians = (h * Math.PI) / 180;
  const a = C * Math.cos(radians);
  const bb = C * Math.sin(radians);
  const l = (L + 0.3963377774 * a + 0.2158037573 * bb) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * bb) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * bb) ** 3;
  return {
    r: 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    g: -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    b: -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  };
}

/** The same lightness and hue, with the chroma lowered until the colour fits in sRGB. */
function inGamut(color: Oklch): Oklch {
  const fits = (C: number) => {
    const linear = linearOf({ ...color, C });
    return [linear.r, linear.g, linear.b].every((part) => part >= -0.0001 && part <= 1.0001);
  };
  if (fits(color.C)) return color;
  let low = 0;
  let high = color.C;
  for (let step = 0; step < 24; step += 1) {
    const middle = (low + high) / 2;
    if (fits(middle)) low = middle;
    else high = middle;
  }
  return { ...color, C: low };
}

export function oklchToRgb(color: Oklch): Rgb {
  const linear = linearOf(inGamut({ ...color, L: Math.min(1, Math.max(0, color.L)) }));
  return {
    r: Math.round(fromLinear(linear.r)),
    g: Math.round(fromLinear(linear.g)),
    b: Math.round(fromLinear(linear.b)),
  };
}

/** `oklch(L C h)` or `oklch(L C h / A%)`, as components/ui/theme.css writes its colours; undefined otherwise. */
export function parseOklch(value: string): Rgba | undefined {
  const match = /^oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*(?:\/\s*([\d.]+)(%?)\s*)?\)$/.exec(
    value.trim(),
  );
  if (match === null) return undefined;
  const rgb = oklchToRgb({ L: Number(match[1]), C: Number(match[2]), h: Number(match[3]) });
  const alpha = match[4] === undefined ? 1 : Number(match[4]) / (match[5] === "%" ? 100 : 1);
  return { ...rgb, a: alpha };
}

/**
 * Moves the lightness of `base` until it stands out from every surface by
 * `minContrast`, toward white or toward black; the closest it can get when
 * nothing reaches it.
 */
export function solveLightness(
  base: Oklch,
  against: ReadonlyArray<Rgb>,
  minContrast: number,
  direction: "lighter" | "darker",
): Oklch {
  const contrastOf = (color: Oklch) =>
    Math.min(...against.map((surface) => contrastRatio(oklchToRgb(color), surface)));
  if (contrastOf(base) >= minContrast) return base;
  let low = direction === "lighter" ? base.L : 0;
  let high = direction === "lighter" ? 1 : base.L;
  for (let step = 0; step < 20; step += 1) {
    const middle = (low + high) / 2;
    const reaches = contrastOf({ ...base, L: middle }) >= minContrast;
    if (direction === "lighter") {
      if (reaches) high = middle;
      else low = middle;
    } else if (reaches) low = middle;
    else high = middle;
  }
  return { ...base, L: direction === "lighter" ? high : low };
}

/**
 * `color` moved in lightness only, keeping its hue, until it reads on
 * `surface` with `minContrast`.
 */
export function readableOn(color: Rgb, surface: Rgb, minContrast: number): Rgb {
  if (contrastRatio(color, surface) >= minContrast) return color;
  const direction = isDarkColor(surface) ? "lighter" : "darker";
  return oklchToRgb(solveLightness(rgbToOklch(color), [surface], minContrast, direction));
}

const WHITE: Rgb = { r: 255, g: 255, b: 255 };
const BLACK: Rgb = { r: 0, g: 0, b: 0 };

/** White or black, whichever reads best on `background`. */
export function foregroundOn(background: Rgb): Rgb {
  return contrastRatio(background, WHITE) >= contrastRatio(background, BLACK) ? WHITE : BLACK;
}

/**
 * `foreground` softened toward `background` as far as it still reads on each
 * surface with `minContrast`: a muted text.
 */
export function softened(
  foreground: Rgb,
  background: Rgb,
  surfaces: ReadonlyArray<Rgb>,
  amount: number,
  minContrast: number,
): Rgb {
  const reads = (color: Rgb) =>
    surfaces.every((surface) => contrastRatio(color, surface) >= minContrast);
  const full = mix(foreground, background, amount);
  if (reads(full)) return full;
  let best = foreground;
  let low = 0;
  let high = amount;
  for (let step = 0; step < 14; step += 1) {
    const middle = (low + high) / 2;
    const candidate = mix(foreground, background, middle);
    if (reads(candidate)) {
      best = candidate;
      low = middle;
    } else high = middle;
  }
  return best;
}
