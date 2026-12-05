// What the colour picker (`components/ui/color-picker.tsx`) computes, pure: a
// colour as hue, saturation, brightness and opacity, to and from hex; what a
// typed colour says (hex or `rgb()`); where a key moves the area or a slider;
// and the name of a hue, said to a screen reader. Hex is read and written here,
// the same way as `theme/color.ts`, so the components stand without it.

export interface Rgb {
  readonly r: number;
  readonly g: number;
  readonly b: number;
}

export interface Rgba extends Rgb {
  /** From 0 to 1. */
  readonly a: number;
}

const HEX = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;

/** One channel of a hex colour, a digit doubled when written short. */
const expand = (part: string) => Number.parseInt(part + part, 16);

/** `#rgb`, `#rgba`, `#rrggbb` or `#rrggbbaa`; undefined for anything else. */
export function parseHex(value: string): Rgba | undefined {
  if (!HEX.test(value)) return undefined;
  const hex = value.slice(1);
  if (hex.length <= 4) {
    return {
      r: expand(hex[0] ?? ""),
      g: expand(hex[1] ?? ""),
      b: expand(hex[2] ?? ""),
      a: hex.length === 4 ? expand(hex[3] ?? "") / 255 : 1,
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

/** Hue from 0 to 360, saturation, brightness and opacity from 0 to 1. */
export interface Hsva {
  readonly h: number;
  readonly s: number;
  readonly v: number;
  readonly a: number;
}

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

export function rgbToHsv({ r, g, b }: Rgb, a = 1, hue = 0): Hsva {
  const [red, green, blue] = [r / 255, g / 255, b / 255];
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const delta = max - min;
  let h = hue;
  if (delta > 0) {
    if (max === red) h = 60 * (((green - blue) / delta + 6) % 6);
    else if (max === green) h = 60 * ((blue - red) / delta + 2);
    else h = 60 * ((red - green) / delta + 4);
  }
  return { h, s: max === 0 ? 0 : delta / max, v: max, a };
}

function hsvToRgb({ h, s, v }: Pick<Hsva, "h" | "s" | "v">): Rgb {
  const f = (n: number) => {
    const k = (n + h / 60) % 6;
    return 255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1)));
  };
  return { r: f(5), g: f(3), b: f(1) };
}

/** Lowercase `#rrggbb`, or `#rrggbbaa` when `alpha` is taken and the colour is not opaque. */
export const hsvToHex = (color: Hsva, alpha: boolean): string =>
  toHex({ ...hsvToRgb(color), ...(alpha ? { a: Math.round(color.a * 100) / 100 } : {}) });

const RGB =
  /^rgba?\(\s*([\d.]+)\s*[, ]\s*([\d.]+)\s*[, ]\s*([\d.]+)\s*(?:[,/]\s*([\d.]+)(%?)\s*)?\)$/i;

/** A colour as typed: hex (`#rgb`, `#rrggbb`, with or without its `#`, and alpha) or `rgb()`. */
export function readColor(text: string): Rgba | undefined {
  const typed = text.trim();
  const hex = parseHex(typed.startsWith("#") ? typed : `#${typed}`);
  if (hex !== undefined) return hex;
  const found = RGB.exec(typed);
  if (found === null) return undefined;
  const [r, g, b] = [found[1], found[2], found[3]].map(Number) as [number, number, number];
  if ([r, g, b].some((part) => part > 255)) return undefined;
  const alpha = found[4] === undefined ? 1 : Number(found[4]) / (found[5] === "%" ? 100 : 1);
  return { r, g, b, a: clamp(alpha, 0, 1) };
}

/** A colour of the picker from a hex value; keeps `hue` where the colour has none (a grey). */
export function hsvOf(value: string, hue = 0): Hsva {
  const read = readColor(value) ?? { r: 0, g: 0, b: 0, a: 1 };
  return rgbToHsv(read, read.a, hue);
}

/**
 * Where a key moves the area (saturation across, brightness up): the arrows by
 * one percent (ten with Shift), Page Up and Down the brightness by ten, Home
 * and End no or full saturation. Undefined for another key.
 */
export function moveArea(color: Hsva, key: string, shift: boolean): Hsva | undefined {
  const step = shift ? 0.1 : 0.01;
  switch (key) {
    case "ArrowLeft":
      return { ...color, s: clamp(color.s - step, 0, 1) };
    case "ArrowRight":
      return { ...color, s: clamp(color.s + step, 0, 1) };
    case "ArrowUp":
      return { ...color, v: clamp(color.v + step, 0, 1) };
    case "ArrowDown":
      return { ...color, v: clamp(color.v - step, 0, 1) };
    case "PageUp":
      return { ...color, v: clamp(color.v + 0.1, 0, 1) };
    case "PageDown":
      return { ...color, v: clamp(color.v - 0.1, 0, 1) };
    case "Home":
      return { ...color, s: 0 };
    case "End":
      return { ...color, s: 1 };
    default:
      return undefined;
  }
}

/**
 * Where a key moves a slider from `value` between `min` and `max`: the arrows
 * by one (ten with Shift), Page Up and Down by ten, Home and End to its ends.
 */
export function moveSlider(
  value: number,
  key: string,
  shift: boolean,
  min: number,
  max: number,
): number | undefined {
  const step = shift ? 10 : 1;
  switch (key) {
    case "ArrowLeft":
    case "ArrowDown":
      return clamp(value - step, min, max);
    case "ArrowRight":
    case "ArrowUp":
      return clamp(value + step, min, max);
    case "PageDown":
      return clamp(value - 10, min, max);
    case "PageUp":
      return clamp(value + 10, min, max);
    case "Home":
      return min;
    case "End":
      return max;
    default:
      return undefined;
  }
}

/** The family a hue belongs to, for a screen reader: "210°, blue". */
export type HueName = "red" | "orange" | "yellow" | "green" | "cyan" | "blue" | "purple" | "pink";

export function hueName(hue: number): HueName {
  const h = ((hue % 360) + 360) % 360;
  if (h < 15 || h >= 345) return "red";
  if (h < 45) return "orange";
  if (h < 70) return "yellow";
  if (h < 165) return "green";
  if (h < 195) return "cyan";
  if (h < 255) return "blue";
  if (h < 290) return "purple";
  return "pink";
}
