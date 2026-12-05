// A group of panels that handles resize, side by side or stacked: each panel
// is sized in pixels or shares the room left, between a least and a most
// size, and some fold away. A handle answers the pointer, the arrow keys,
// Home and End, and Enter or a double click, which fold a collapsible panel
// and bring another back to its first size. The layout is kept under
// `storageKey`, or left to `layout` and `onLayoutChange`. `ResizeHandle`
// alone sizes anything else, such as a sidebar.
import { cn } from "cn";
import {
  type CSSProperties,
  Fragment,
  type PointerEvent,
  type ReactNode,
  type Ref,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";

import {
  EMPTY_LAYOUT,
  handleValues,
  layoutOf,
  movePanels,
  moveToBound,
  PANEL_STEP,
  type PanelBox,
  panelBoxes,
  type PanelLayout,
  type PanelSpec,
  readPanelLayout,
  togglePanel,
} from "./lib/panels.ts";

export interface ResizablePanel extends PanelSpec {
  /** What the panel is called, for the label of its handle. */
  readonly name?: string;
  readonly content: ReactNode;
  readonly className?: string;
}

export interface ResizableLabels {
  /** Names a handle, with the name of the panel it sizes when it has one. */
  readonly resize: (panel?: string) => string;
  /** How to use a handle. */
  readonly hint: string;
}

/** What the keyboard asks of a handle: a step back or forward, the least or the most size, and Enter. */
export type HandleKey = "back" | "forward" | "least" | "most" | "toggle";

function keyOf(key: string, orientation: "vertical" | "horizontal"): HandleKey | undefined {
  if (key === (orientation === "vertical" ? "ArrowLeft" : "ArrowUp")) return "back";
  if (key === (orientation === "vertical" ? "ArrowRight" : "ArrowDown")) return "forward";
  if (key === "Home") return "least";
  if (key === "End") return "most";
  return key === "Enter" ? "toggle" : undefined;
}

/**
 * The handle between two panels, or at the edge of one: a separator that
 * reports a drag in pixels and what the keyboard asks. It draws nothing of
 * its own: `className` gives its place and its look (`data-dragging` while
 * it is dragged).
 */
function ResizeHandle({
  orientation,
  label,
  title,
  controls,
  value,
  min,
  max,
  onMoveStart,
  onMove,
  onMoveEnd,
  onKey,
  className,
  ref,
}: {
  /** How the handle's line runs: vertical between panels side by side. */
  readonly orientation: "vertical" | "horizontal";
  readonly label: string;
  readonly title?: string;
  /** The id of the panel it sizes. */
  readonly controls?: string;
  /** The size of that panel and its bounds, in pixels. */
  readonly value: number;
  readonly min: number;
  readonly max: number;
  readonly onMoveStart?: () => void;
  /** The pixels moved since the drag began, along the group. */
  readonly onMove: (delta: number) => void;
  readonly onMoveEnd?: (delta: number) => void;
  /** An arrow key, Home, End or Enter; a double click asks what Enter does. */
  readonly onKey: (key: HandleKey) => void;
  readonly className?: string;
  readonly ref?: Ref<HTMLDivElement>;
}) {
  const drag = useRef<{ readonly from: number; delta: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const along = (event: PointerEvent) => (orientation === "vertical" ? event.clientX : event.clientY);
  const end = () => {
    const moved = drag.current;
    if (moved === null) return;
    drag.current = null;
    setDragging(false);
    onMoveEnd?.(moved.delta);
  };
  return (
    <div
      ref={ref}
      role="separator"
      aria-orientation={orientation}
      aria-label={label}
      aria-controls={controls}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      tabIndex={0}
      title={title}
      data-slot="resize-handle"
      data-dragging={dragging ? "" : undefined}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = { from: along(event), delta: 0 };
        setDragging(true);
        onMoveStart?.();
      }}
      onPointerMove={(event) => {
        const moved = drag.current;
        if (moved === null) return;
        moved.delta = along(event) - moved.from;
        onMove(moved.delta);
      }}
      onPointerUp={end}
      onPointerCancel={end}
      onLostPointerCapture={end}
      onKeyDown={(event) => {
        const key = keyOf(event.key, orientation);
        if (key === undefined) return;
        event.preventDefault();
        onKey(key);
      }}
      onDoubleClick={() => onKey("toggle")}
      className={cn("touch-none outline-none", className)}
    />
  );
}

// A hairline with a wider grip around it, which thickens under the pointer, the focus and a drag.
const HANDLE =
  "relative z-10 shrink-0 bg-border before:absolute before:bg-primary before:opacity-0 before:transition-opacity after:absolute hover:before:opacity-100 focus-visible:before:opacity-100 data-dragging:before:opacity-100";
const HANDLE_VERTICAL =
  "w-px cursor-col-resize before:inset-y-0 before:-left-px before:w-[3px] after:inset-y-0 after:-left-1 after:w-2";
const HANDLE_HORIZONTAL =
  "h-px cursor-row-resize before:inset-x-0 before:-top-px before:h-[3px] after:inset-x-0 after:-top-1 after:h-2";

function boxStyle(box: PanelBox, horizontal: boolean): CSSProperties {
  const flex = box.shares ? `${box.size} 1 0px` : `0 1 ${box.size}px`;
  const max = Number.isFinite(box.max) ? box.max : undefined;
  return horizontal
    ? { flex, minWidth: box.min, ...(max === undefined ? {} : { maxWidth: max }) }
    : { flex, minHeight: box.min, ...(max === undefined ? {} : { maxHeight: max }) };
}

/** The layout kept under a key of this browser's storage, which may be missing or refuse. */
function storedLayout(key: string | undefined, panels: ReadonlyArray<PanelSpec>): PanelLayout {
  if (key === undefined) return EMPTY_LAYOUT;
  try {
    const raw = globalThis.localStorage?.getItem(key) ?? null;
    return raw === null ? EMPTY_LAYOUT : readPanelLayout(JSON.parse(raw), panels);
  } catch {
    return EMPTY_LAYOUT;
  }
}

function ResizablePanels({
  panels,
  direction = "horizontal",
  layout,
  onLayoutChange,
  storageKey,
  labels,
  className,
}: {
  /** The panels, in order. A panel with no `size` shares the room the sized ones leave. */
  readonly panels: ReadonlyArray<ResizablePanel>;
  /** Side by side, or stacked. */
  readonly direction?: "horizontal" | "vertical";
  /** The layout, when the application keeps it itself. */
  readonly layout?: PanelLayout;
  readonly onLayoutChange?: (layout: PanelLayout) => void;
  /** The key of this browser's storage the layout is kept under: start it with the application's own. */
  readonly storageKey?: string;
  readonly labels: ResizableLabels;
  readonly className?: string;
}) {
  const [own, setOwn] = useState(() => storedLayout(storageKey, panels));
  const current = layout ?? own;
  const horizontal = direction === "horizontal";
  const id = useId();
  const group = useRef<HTMLDivElement>(null);
  // A drag: the sizes and the layout it began from, and the layout it has reached.
  const move = useRef<{ readonly sizes: number[]; readonly from: PanelLayout; last: PanelLayout } | null>(null);
  const [measured, setMeasured] = useState<ReadonlyArray<number>>([]);
  const boxes = panelBoxes(panels, current);

  /** The size of each panel on screen, 0 for a folded one. */
  const measure = () =>
    [...(group.current?.querySelectorAll<HTMLElement>(':scope > [data-slot="resizable-panel"]') ?? [])].map(
      (panel) => {
        if (panel.hidden) return 0;
        const box = panel.getBoundingClientRect();
        return horizontal ? box.width : box.height;
      },
    );
  const show = (next: PanelLayout) => {
    setOwn(next);
    onLayoutChange?.(next);
  };
  const keep = (next: PanelLayout) => {
    if (storageKey === undefined) return;
    try {
      globalThis.localStorage?.setItem(storageKey, JSON.stringify(next));
    } catch {
      // Not saved: the layout holds until the page is reloaded.
    }
  };

  // The handles tell the sizes on screen: read them when the layout or the group's own size changes.
  const read = useCallback(() => {
    const now = [...(group.current?.querySelectorAll<HTMLElement>(':scope > [data-slot="resizable-panel"]') ?? [])].map(
      (panel) => (panel.hidden ? 0 : Math.round(horizontal ? panel.offsetWidth : panel.offsetHeight)),
    );
    setMeasured((before) => (before.length === now.length && before.every((size, at) => size === now[at]) ? before : now));
  }, [horizontal]);
  useEffect(read, [read, current, panels.length]);
  useEffect(() => {
    const element = group.current;
    if (element === null) return undefined;
    const observer = new ResizeObserver(read);
    observer.observe(element);
    return () => observer.disconnect();
  }, [read]);

  const onKey = (index: number, key: HandleKey) => {
    const sizes = measure();
    let next: PanelLayout;
    if (key === "toggle") {
      const panel = panels[handleValues(panels, sizes, index).panel];
      if (panel === undefined) return;
      next = togglePanel(panels, current, panel.id);
    } else {
      const delta =
        key === "back" ? -PANEL_STEP : key === "forward" ? PANEL_STEP : moveToBound(panels, sizes, index, key);
      next = layoutOf(panels, movePanels(panels, sizes, index, delta, false), current);
    }
    show(next);
    keep(next);
  };

  return (
    <div
      ref={group}
      data-slot="resizable-panels"
      data-direction={direction}
      className={cn("flex min-h-0 min-w-0 overflow-hidden", horizontal ? "flex-row" : "flex-col", className)}
    >
      {panels.map((panel, at) => {
        const box = boxes[at];
        if (box === undefined) return null;
        // The handle before this panel sizes it or the one before.
        const values = at === 0 ? null : handleValues(panels, measured, at - 1);
        return (
          <Fragment key={panel.id}>
            {values === null ? null : (
              <ResizeHandle
                orientation={horizontal ? "vertical" : "horizontal"}
                label={labels.resize(panels[values.panel]?.name)}
                title={labels.hint}
                controls={`${id}-${values.panel}`}
                value={values.now}
                min={values.min}
                max={values.max}
                onMoveStart={() => {
                  move.current = { sizes: measure(), from: current, last: current };
                }}
                onMove={(delta) => {
                  const moving = move.current;
                  if (moving === null) return;
                  moving.last = layoutOf(panels, movePanels(panels, moving.sizes, at - 1, delta), moving.from);
                  show(moving.last);
                }}
                onMoveEnd={() => {
                  if (move.current !== null) keep(move.current.last);
                  move.current = null;
                }}
                onKey={(key) => onKey(at - 1, key)}
                className={cn(HANDLE, horizontal ? HANDLE_VERTICAL : HANDLE_HORIZONTAL)}
              />
            )}
            <div
              id={`${id}-${at}`}
              data-slot="resizable-panel"
              hidden={box.folded}
              style={boxStyle(box, horizontal)}
              className={cn("min-h-0 min-w-0 overflow-auto", panel.className)}
            >
              {panel.content}
            </div>
          </Fragment>
        );
      })}
    </div>
  );
}

export { ResizablePanels, ResizeHandle };
