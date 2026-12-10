// The sizes of a group of panels set by handles: panels side by side or
// stacked, each sized in pixels or sharing the room the sized ones leave,
// between a least and a most size, some folding away. The page's layout fits
// the panels in the group (resizable.tsx); these rules say what a handle
// moves and what is kept. Pure: no DOM, no React.

/** One panel of a group. */
export interface PanelSpec {
  readonly id: string;
  /** Its size at first, in pixels. Left out, the panel shares the room the sized ones leave. */
  readonly size?: number;
  /** The least it can be, in pixels: 48 when left out. */
  readonly min?: number;
  /** The most it can be, in pixels: no limit when left out. */
  readonly max?: number;
  /** It folds away once dragged under half its least size, or from its handle (Enter, a double click). */
  readonly collapsible?: boolean;
}

/**
 * A layout as kept: for a sized panel its pixels, for a sharing one its
 * share of the room left (1 is an even share), and the folded panels. A
 * folded panel keeps its size for when it unfolds.
 */
export interface PanelLayout {
  readonly sizes: Readonly<Record<string, number>>;
  readonly collapsed: ReadonlyArray<string>;
}

/** How a panel takes its place in the group. */
export interface PanelBox {
  /** Folded away: not shown. */
  readonly folded: boolean;
  /** It takes the room left, in proportion to `size`; otherwise `size` is its pixels. */
  readonly shares: boolean;
  readonly size: number;
  readonly min: number;
  /** Infinity for no limit. */
  readonly max: number;
}

/** What a handle tells of the panel it sizes, in pixels. */
export interface HandleValues {
  /** The index of the panel the handle sizes. */
  readonly panel: number;
  readonly now: number;
  readonly min: number;
  readonly max: number;
}

export const EMPTY_LAYOUT: PanelLayout = { sizes: {}, collapsed: [] };
/** The least size of a panel that gives none. */
export const PANEL_MIN = 48;
/** What an arrow key moves a handle by. */
export const PANEL_STEP = 16;

const least = (spec: PanelSpec) => Math.max(0, spec.min ?? PANEL_MIN);
const most = (spec: PanelSpec) => Math.max(least(spec), spec.max ?? Number.POSITIVE_INFINITY);
const clamp = (spec: PanelSpec, size: number) => Math.min(most(spec), Math.max(least(spec), size));

/** A layout as stored: sizes that are numbers, for the panels there are, else nothing. */
export function readPanelLayout(value: unknown, specs: ReadonlyArray<PanelSpec>): PanelLayout {
  if (typeof value !== "object" || value === null) return EMPTY_LAYOUT;
  const { sizes, collapsed } = value as { readonly sizes?: unknown; readonly collapsed?: unknown };
  const kept: Record<string, number> = {};
  if (typeof sizes === "object" && sizes !== null) {
    for (const spec of specs) {
      const size = (sizes as Record<string, unknown>)[spec.id];
      if (typeof size !== "number" || !Number.isFinite(size) || size <= 0) continue;
      kept[spec.id] = spec.size === undefined ? size : clamp(spec, size);
    }
  }
  const folded = Array.isArray(collapsed)
    ? specs.filter((spec) => spec.collapsible === true && collapsed.includes(spec.id)).map((spec) => spec.id)
    : [];
  return { sizes: kept, collapsed: folded };
}

/**
 * How each panel takes its place. When no sharing panel is open, the last
 * open one takes the room left, so that the group stays full.
 */
export function panelBoxes(specs: ReadonlyArray<PanelSpec>, layout: PanelLayout): PanelBox[] {
  const folded = specs.map((spec) => spec.collapsible === true && layout.collapsed.includes(spec.id));
  const shares = specs.some((spec, at) => spec.size === undefined && folded[at] !== true);
  const last = folded.lastIndexOf(false);
  return specs.map((spec, at) => {
    if (spec.size === undefined) {
      return {
        folded: folded[at] === true,
        shares: true,
        size: layout.sizes[spec.id] ?? 1,
        min: least(spec),
        max: most(spec),
      };
    }
    if (!shares && at === last) {
      return { folded: false, shares: true, size: 1, min: least(spec), max: Number.POSITIVE_INFINITY };
    }
    const size = clamp(spec, layout.sizes[spec.id] ?? spec.size);
    return { folded: folded[at] === true, shares: false, size, min: least(spec), max: most(spec) };
  });
}

/**
 * The sizes after the handle that follows panel `index` has moved by `delta`
 * pixels, from the sizes measured when the move began (0 for a folded
 * panel). Panels give room nearest the handle first, down to their least
 * size, and take it nearest first, up to their most: the total stays the
 * same. With `fold`, a collapsible panel beside the handle folds once pushed
 * under half its least size, before any panel further away gives room, and
 * unfolds once pulled as far; without it, no panel folds or unfolds.
 */
export function movePanels(
  specs: ReadonlyArray<PanelSpec>,
  start: ReadonlyArray<number>,
  index: number,
  delta: number,
  fold = true,
): number[] {
  const sizes = specs.map((_, at) => Math.max(0, start[at] ?? 0));
  if (delta === 0 || Number.isNaN(delta) || index < 0 || index >= specs.length - 1) return sizes;
  const open = sizes.map((size) => size > 0);
  const before = specs
    .map((_, at) => at)
    .filter((at) => at <= index)
    .reverse();
  const after = specs.map((_, at) => at).filter((at) => at > index);
  const [growing, shrinking] = delta > 0 ? [before, after] : [after, before];
  const spec = (at: number) => specs[at] as PanelSpec;
  const size = (at: number) => sizes[at] ?? 0;
  const first = growing[0] as number;
  const nearest = shrinking[0] as number;
  let wanted = Math.abs(delta);

  // A folded panel beside the handle stays so until pulled past half its least size.
  const unfolds = open[first] !== true;
  if (unfolds) {
    if (!fold || spec(first).collapsible !== true || wanted < least(spec(first)) / 2) return sizes;
    wanted = Math.max(wanted, least(spec(first)));
  }
  let room = 0;
  for (const at of growing) if (at === first || open[at] === true) room += most(spec(at)) - size(at);
  let give = 0;
  for (const at of shrinking) if (open[at] === true) give += size(at) - least(spec(at));

  // A collapsible panel beside the handle gives up to its least size, then folds once pushed past half of it.
  let folds = false;
  if (fold && open[nearest] === true && spec(nearest).collapsible === true) {
    const spare = size(nearest) - least(spec(nearest));
    folds = wanted > spare + least(spec(nearest)) / 2 && room >= size(nearest);
    if (folds) {
      give += least(spec(nearest));
      wanted = Math.max(wanted, size(nearest));
    } else {
      give = spare;
    }
  }
  const amount = Math.min(wanted, give, room);
  if (amount <= 0 || (unfolds && amount < least(spec(first)))) return specs.map((_, at) => Math.max(0, start[at] ?? 0));

  let left = amount;
  for (const at of shrinking) {
    if (open[at] !== true || left <= 0) continue;
    const taken = Math.min(left, size(at) - (folds && at === nearest ? 0 : least(spec(at))));
    sizes[at] = size(at) - taken;
    left -= taken;
  }
  left = amount;
  for (const at of growing) {
    if (left <= 0) break;
    if (at !== first && open[at] !== true) continue;
    const given = Math.min(left, most(spec(at)) - size(at));
    sizes[at] = size(at) + given;
    left -= given;
  }
  return sizes;
}

/**
 * The layout that gives these sizes: pixels for the sized panels, shares
 * for the others, and the collapsible panels that measure nothing as folded.
 * A folded panel keeps the size `previous` had for it.
 */
export function layoutOf(
  specs: ReadonlyArray<PanelSpec>,
  sizes: ReadonlyArray<number>,
  previous: PanelLayout = EMPTY_LAYOUT,
): PanelLayout {
  const kept: Record<string, number> = { ...previous.sizes };
  const collapsed: string[] = [];
  const shared = specs.flatMap((spec, at) => (spec.size === undefined && (sizes[at] ?? 0) > 0 ? [sizes[at] ?? 0] : []));
  const mean = shared.reduce((sum, size) => sum + size, 0) / shared.length;
  specs.forEach((spec, at) => {
    const size = sizes[at] ?? 0;
    if (size <= 0) {
      if (spec.collapsible === true) collapsed.push(spec.id);
      return;
    }
    kept[spec.id] = spec.size === undefined ? Math.round((size / mean) * 10_000) / 10_000 : Math.round(size);
  });
  return { sizes: kept, collapsed };
}

/**
 * The panel a handle sizes, of the two beside it, and its size and bounds:
 * a collapsible one first, then a sized one, then the one before the handle.
 */
export function handleValues(
  specs: ReadonlyArray<PanelSpec>,
  sizes: ReadonlyArray<number>,
  index: number,
): HandleValues {
  const rank = (at: number) => (specs[at]?.collapsible === true ? 2 : 0) + (specs[at]?.size === undefined ? 0 : 1);
  const panel = rank(index + 1) > rank(index) ? index + 1 : index;
  const spec = specs[panel];
  if (spec === undefined) return { panel, now: 0, min: 0, max: 0 };
  const now = sizes[panel] ?? 0;
  // What the panels on the other side of the handle can give.
  let give = 0;
  specs.forEach((other, at) => {
    const size = sizes[at] ?? 0;
    if ((panel === index ? at > index : at <= index) && size > 0) give += size - least(other);
  });
  return {
    panel,
    now: Math.round(now),
    min: spec.collapsible === true ? 0 : Math.round(least(spec)),
    max: Math.round(Math.max(now, Math.min(most(spec), now + give))),
  };
}

/** The move of the handle after panel `index` that brings the panel it sizes to its least or its most size. */
export function moveToBound(
  specs: ReadonlyArray<PanelSpec>,
  sizes: ReadonlyArray<number>,
  index: number,
  bound: "least" | "most",
): number {
  const { panel } = handleValues(specs, sizes, index);
  const spec = specs[panel];
  const size = sizes[panel] ?? 0;
  if (spec === undefined || size <= 0) return 0;
  const grows = bound === "most" ? Number.POSITIVE_INFINITY : least(spec) - size;
  return panel === index ? grows : -grows;
}

/**
 * Folds or unfolds a collapsible panel. Another one goes back to its first
 * size; a sharing one brings every share back to even.
 */
export function togglePanel(specs: ReadonlyArray<PanelSpec>, layout: PanelLayout, id: string): PanelLayout {
  const spec = specs.find((item) => item.id === id);
  if (spec === undefined) return layout;
  if (spec.collapsible === true) {
    const collapsed = layout.collapsed.includes(id)
      ? layout.collapsed.filter((item) => item !== id)
      : [...layout.collapsed, id];
    return { sizes: layout.sizes, collapsed };
  }
  const reset = (item: PanelSpec) => (spec.size === undefined ? item.size === undefined : item.id === id);
  const dropped = new Set(specs.filter(reset).map((item) => item.id));
  const sizes = Object.fromEntries(Object.entries(layout.sizes).filter(([key]) => !dropped.has(key)));
  return { sizes, collapsed: layout.collapsed };
}
