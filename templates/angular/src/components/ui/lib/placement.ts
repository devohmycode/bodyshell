// Where a floating part (a menu, a popover, a tooltip) stands beside what it
// hangs from: a side, and an end of that side when it is not centred
// ("bottom-start"). Given to the Angular CDK's connected overlay as the
// places to try in order: the one asked for, then the other side where it
// would not fit.
import type { ConnectedPosition } from "@angular/cdk/overlay";

type Side = "top" | "bottom" | "left" | "right";
type End = "start" | "end";

export type Placement = Side | `${Side}-${End}`;

const OTHER_SIDE: Readonly<Record<Side, Side>> = {
  top: "bottom",
  bottom: "top",
  left: "right",
  right: "left",
};

/** One place: on `side`, at one `end` of it or centred, `gutter` pixels away. */
function place(side: Side, end: End | undefined, gutter: number): ConnectedPosition {
  const across = end ?? "center";
  const along = end === undefined ? "center" : end === "start" ? "top" : "bottom";
  switch (side) {
    case "top":
      return { originX: across, originY: "top", overlayX: across, overlayY: "bottom", offsetY: -gutter };
    case "bottom":
      return { originX: across, originY: "bottom", overlayX: across, overlayY: "top", offsetY: gutter };
    case "left":
      return { originX: "start", originY: along, overlayX: "end", overlayY: along, offsetX: -gutter };
    case "right":
      return { originX: "end", originY: along, overlayX: "start", overlayY: along, offsetX: gutter };
  }
}

/** The places to try, in order, for a placement and the space kept from the trigger. */
export function positionsOf(placement: Placement, gutter: number): ConnectedPosition[] {
  const [side, end] = placement.split("-") as [Side, End | undefined];
  const places = [place(side, end, gutter), place(OTHER_SIDE[side], end, gutter)];
  if (end !== undefined) {
    const otherEnd = end === "start" ? "end" : "start";
    places.push(place(side, otherEnd, gutter), place(OTHER_SIDE[side], otherEnd, gutter));
  }
  return places;
}
