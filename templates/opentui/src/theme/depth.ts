// What may be written to the terminal at a colour depth. The palette already gives each of its colours in the form
// the depth takes (src/theme/palette.ts); this pass over each finished frame holds everything else to it: the cells
// OpenTUI fills itself (it gives a blank cell a 24-bit white that is never seen) and a colour a component would
// write by hand. So NO_COLOR really writes no colour, and a 16-colour terminal only gets its own 16 colours.

import { RGBA, type OptimizedBuffer } from '@opentui/core';
import type { ColorDepth } from '../terminal.ts';

/** The levels of each channel in the 6 × 6 × 6 cube of the 256 colours. */
const CUBE: readonly number[] = [0, 95, 135, 175, 215, 255];

const closest = (value: number): number => CUBE.reduce((best, level, i) => (Math.abs(level - value) < Math.abs(CUBE[best]! - value) ? i : best), 0);

/** The nearest of the 256 colours to a 24-bit one: in the colour cube (16 to 231) or on the grey ramp (232 to 255). */
export function nearest256(r: number, g: number, b: number): number {
  const [cr, cg, cb] = [closest(r), closest(g), closest(b)];
  const grey = Math.max(0, Math.min(23, Math.round(((r + g + b) / 3 - 8) / 10)));
  const level = 8 + grey * 10;
  const distance = (x: number, y: number, z: number) => (x - r) ** 2 + (y - g) ** 2 + (z - b) ** 2;
  return distance(level, level, level) < distance(CUBE[cr]!, CUBE[cg]!, CUBE[cb]!) ? 232 + grey : 16 + 36 * cr + 6 * cg + cb;
}

/**
 * The colour a cell takes at a depth in place of `color`, or null when `color` is already one the depth takes:
 * without colour, the terminal's own; in 16 colours, an index up to 15 or the terminal's own; in 256 colours, an
 * index, the nearest for a 24-bit colour.
 */
export function heldColor(color: RGBA, depth: ColorDepth, background: boolean): RGBA | null {
  // The terminal's own colours, and a cell that paints nothing, are written without a colour code.
  if (depth === 'truecolor' || color.intent === 'default' || color.a === 0) return null;
  const own = () => (background ? RGBA.defaultBackground() : RGBA.defaultForeground());
  if (depth === 'none') return own();
  if (color.intent === 'indexed') return depth === '16' && color.slot > 15 ? own() : null;
  if (depth === '16') return own();
  const [r, g, b] = color.toInts();
  return RGBA.fromIndex(nearest256(r, g, b));
}

/** One plane of a frame (the text colours or the background colours, four numbers a cell), held to a depth. */
function hold(plane: Uint16Array, depth: ColorDepth, background: boolean): void {
  // Cells come in long runs of one colour: the answer for a colour is kept until the colour changes.
  let seen: [number, number, number, number] = [-1, -1, -1, -1];
  let held: Uint16Array | null = null;
  for (let i = 0; i + 3 < plane.length; i += 4) {
    if (plane[i] !== seen[0] || plane[i + 1] !== seen[1] || plane[i + 2] !== seen[2] || plane[i + 3] !== seen[3]) {
      seen = [plane[i]!, plane[i + 1]!, plane[i + 2]!, plane[i + 3]!];
      held = heldColor(new RGBA(plane.subarray(i, i + 4)), depth, background)?.buffer ?? null;
    }
    if (held) plane.set(held, i);
  }
}

/** Holds a finished frame to a colour depth. The shell gives it to the renderer as a pass after each frame. */
export function holdToDepth(buffer: OptimizedBuffer, depth: ColorDepth): void {
  if (depth === 'truecolor') return;
  const { fg, bg } = buffer.buffers;
  hold(fg, depth, false);
  hold(bg, depth, true);
}
