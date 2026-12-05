// Where the marker under a chosen option stands, and how it slides there by
// `transform` alone: it takes the new box at once, then starts drawn over the
// old one (a translation and a scale from its top left corner) and moves to
// the new one. At rest its scale is 1, so its corners stay round.

export interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** An underline sits at the bottom of the option; a fill covers it. */
export type MarkerKind = "underline" | "fill";

/** The marker's box for an option's box. */
export function markerBox(option: Box, kind: MarkerKind, thickness = 2): Box {
  return kind === "fill"
    ? option
    : {
        x: option.x,
        y: option.y + option.height - thickness,
        width: option.width,
        height: thickness,
      };
}

/** The marker at rest in its box. */
export const restTransform = (box: Box): string => `translate(${box.x}px, ${box.y}px)`;

/** The marker sized to `to`, drawn over `from`: where its slide starts. */
const scale = (before: number, after: number) => (after > 0 ? before / after : 1);

export function fromTransform(from: Box, to: Box): string {
  return `translate(${from.x}px, ${from.y}px) scale(${scale(from.width, to.width)}, ${scale(from.height, to.height)})`;
}

/** Whether two boxes are the same, so nothing has to move. */
export const sameBox = (a: Box, b: Box): boolean =>
  a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height;
