// A multitrack timeline: tracks with mute, solo and lock, and clips to drag,
// trim, split, copy and paste, with snapping, zoom and scrolling at the edges.
// Every edit goes through a timeline store (lib/timeline.ts), which keeps the
// history to undo it. A playhead follows a media clock (lib/media.ts), a layer
// shows the edits someone proposes as ghosts, and files can be dropped on a track.
import { cn } from "cn";
import {
  HeadphonesIcon,
  LockIcon,
  MagnetIcon,
  MoveHorizontalIcon,
  Redo2Icon,
  ScissorsIcon,
  Trash2Icon,
  Undo2Icon,
  VolumeXIcon,
  ZoomInIcon,
  ZoomOutIcon,
} from "lucide-react";
import {
  type CSSProperties,
  type DragEvent,
  type KeyboardEvent,
  memo,
  type PointerEvent,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

import { Button } from "./button.tsx";
import type { MediaClock } from "./lib/media.ts";
import { ownsKey } from "./lib/media-shortcuts.ts";
import {
  type ClipStep,
  clipBeside,
  clipEnd,
  copyClips,
  type EditRefusal,
  fitScale,
  ghostsOf,
  isAudible,
  moveClips,
  pasteClips,
  projectEnd,
  removeClips,
  rulerLabel,
  rulerStep,
  rulerTicks,
  scrollForZoom,
  snapPoints,
  snapShift,
  splitClips,
  edgeScroll,
  MAX_SCALE,
  setTrack,
  type TimelineClip,
  type TimelineClipboard,
  type TimelineEdit,
  type TimelineGhost,
  type TimelineProject,
  type TimelineProposal,
  type TimelineStore,
  type TimelineTrack,
  type TrackChange,
  trimClip,
  zoomBy,
} from "./lib/timeline.ts";
import { ToggleButton } from "./toggle-button.tsx";

export interface TimelineLabels {
  /** Names the whole timeline. */
  readonly timeline: string;
  /** What a clip is, said after its name. */
  readonly clip: string;
  /** Tells how to work the clips with the keys. */
  readonly keys: string;
  readonly mute: string;
  readonly solo: string;
  readonly lock: string;
  readonly undo: string;
  readonly redo: string;
  readonly split: string;
  readonly remove: string;
  readonly snap: string;
  readonly zoomIn: string;
  readonly zoomOut: string;
  readonly fit: string;
  /** Names the edits that undo and redo name, with split, remove, mute, solo and lock. */
  readonly move: string;
  readonly trim: string;
  readonly cut: string;
  readonly paste: string;
  /** Says a clip and where it is, from its start to its end. */
  readonly clipPlace: (label: string, start: string, end: string) => string;
  /** Names a proposed edit: a clip added, changed or removed. */
  readonly proposed: (label: string, change: TimelineGhost["change"]) => string;
  /** Says an edit done, by its name. */
  readonly done: (label: string) => string;
  /** Says why an edit was refused. */
  readonly refused: (reason: EditRefusal) => string;
  readonly undone: (label: string) => string;
  readonly redone: (label: string) => string;
  readonly copied: (count: number) => string;
}

/** Where dropped files fell: on a track, at a time. */
export interface TimelineDrop {
  readonly trackId: string;
  readonly timeMs: number;
}

const LANE_PX = 48;
const SNAP_PX = 8;
const EDGE_PX = 6;
const DRAG_PX = 3;
// The empty time after the last clip, so that a clip can be dragged past it.
const TAIL_MS = 5000;

const spoken = (ms: number) => rulerLabel(ms, 50);
/** A time as a share of the timeline's length: clips placed so stay in place when the zoom changes the width. */
const share = (ms: number, lengthMs: number) => `${(ms / lengthMs) * 100}%`;
// One empty list for every lane without clips or ghosts, so that the lanes skip rendering again.
const NONE: ReadonlyArray<never> = [];

const KIND_STYLES: Record<string, string> = {
  video: "border-chart-1/60 bg-chart-1/20",
  audio: "border-chart-3/60 bg-chart-3/20",
  text: "border-chart-4/60 bg-chart-4/20",
  other: "border-border bg-muted",
};

/** Where a clip shows during a drag, and how many tracks down it went. */
interface Shown {
  readonly startMs: number;
  readonly durationMs: number;
  readonly rows: number;
}

interface Preview {
  readonly shown: ReadonlyMap<string, Shown>;
  readonly refused: boolean;
  readonly snapMs: number | null;
}

interface Drag {
  readonly mode: "move" | "start" | "end";
  readonly ids: ReadonlyArray<string>;
  readonly pointerId: number;
  readonly x: number;
  readonly y: number;
  readonly scroll: number;
  readonly project: TimelineProject;
  readonly points: ReadonlyArray<number>;
  active: boolean;
  lastX: number;
  lastY: number;
  free: boolean;
  edit: TimelineEdit | null;
}

/** The zoom and the part of the timeline in view, which the ruler follows without the rest rendering again. */
interface Viewport {
  readonly scale: number;
  readonly scrollLeft: number;
  readonly width: number;
}

interface ViewportStore {
  get(): Viewport;
  set(change: Partial<Viewport>): void;
  subscribe(listener: () => void): () => void;
}

function createViewport(initial: Viewport): ViewportStore {
  let state = initial;
  const listeners = new Set<() => void>();
  return {
    get: () => state,
    set(change) {
      const next = { ...state, ...change };
      if (next.scale === state.scale && next.scrollLeft === state.scrollLeft && next.width === state.width) return;
      state = next;
      for (const listener of [...listeners]) listener();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

/** The edge of a clip under the pointer, which a drag trims; none on a clip too narrow to hold both. */
function edgeAt(element: HTMLElement, clientX: number): "start" | "end" | null {
  const box = element.getBoundingClientRect();
  if (box.width < EDGE_PX * 3) return null;
  if (clientX - box.left <= EDGE_PX) return "start";
  if (box.right - clientX <= EDGE_PX) return "end";
  return null;
}

const Clip = memo(function Clip({
  clip,
  kind,
  selected,
  tabbable,
  shown,
  refused,
  quiet,
  locked,
  keysId,
  lengthMs,
  labels,
}: {
  readonly clip: TimelineClip;
  readonly kind: string;
  readonly selected: boolean;
  readonly tabbable: boolean;
  readonly shown: Shown | undefined;
  readonly refused: boolean;
  readonly quiet: boolean;
  readonly locked: boolean;
  readonly keysId: string;
  readonly lengthMs: number;
  readonly labels: TimelineLabels;
}) {
  const startMs = shown?.startMs ?? clip.startMs;
  const durationMs = shown?.durationMs ?? clip.durationMs;
  const style: CSSProperties = {
    left: share(startMs, lengthMs),
    width: share(durationMs, lengthMs),
    transform: shown !== undefined && shown.rows !== 0 ? `translateY(${shown.rows * LANE_PX}px)` : undefined,
  };
  return (
    <div
      role="button"
      tabIndex={tabbable ? 0 : -1}
      aria-pressed={selected}
      aria-roledescription={labels.clip}
      aria-label={labels.clipPlace(clip.label, spoken(clip.startMs), spoken(clipEnd(clip)))}
      aria-describedby={keysId}
      data-clip-id={clip.id}
      data-locked={locked ? "" : undefined}
      style={style}
      className={cn(
        "absolute inset-y-1 flex min-w-1 touch-none items-center overflow-hidden rounded-md border text-xs outline-none select-none",
        "focus-visible:ring-3 focus-visible:ring-ring/50",
        KIND_STYLES[kind],
        locked ? "cursor-not-allowed" : "cursor-grab",
        selected && "border-primary ring-1 ring-primary",
        quiet && "opacity-50",
        shown !== undefined && "z-10 cursor-grabbing shadow-md",
        shown !== undefined && refused && "border-destructive bg-destructive/15",
      )}
    >
      <span className="truncate px-2">{clip.label}</span>
    </div>
  );
});

const Ghost = memo(function Ghost({
  ghost,
  lengthMs,
  labels,
}: {
  readonly ghost: TimelineGhost;
  readonly lengthMs: number;
  readonly labels: TimelineLabels;
}) {
  const { clip, change } = ghost;
  return (
    <div
      role="img"
      aria-label={labels.proposed(clip.label, change)}
      style={{ left: share(clip.startMs, lengthMs), width: share(clip.durationMs, lengthMs) }}
      className={cn(
        "pointer-events-none absolute inset-y-1 z-20 flex items-center overflow-hidden rounded-md border-2 border-dashed px-2 text-xs",
        change === "removed" ? "border-destructive bg-destructive/10 line-through" : "border-primary bg-primary/10",
      )}
    >
      <span className="truncate">{clip.label}</span>
    </div>
  );
});

const Lane = memo(function Lane({
  track,
  clips,
  ghosts,
  selection,
  focusId,
  preview,
  quiet,
  dropAt,
  keysId,
  lengthMs,
  labels,
  onDragOver,
  onDragLeave,
  onDrop,
}: {
  readonly track: TimelineTrack;
  readonly clips: ReadonlyArray<TimelineClip>;
  readonly ghosts: ReadonlyArray<TimelineGhost>;
  readonly selection: ReadonlySet<string>;
  readonly focusId: string | null;
  readonly preview: Preview | null;
  readonly quiet: boolean;
  readonly dropAt: number | null;
  readonly keysId: string;
  readonly lengthMs: number;
  readonly labels: TimelineLabels;
  readonly onDragOver: (event: DragEvent<HTMLDivElement>, trackId: string) => void;
  readonly onDragLeave: () => void;
  readonly onDrop: (event: DragEvent<HTMLDivElement>, trackId: string) => void;
}) {
  return (
    <div
      role="group"
      aria-label={track.label}
      data-track-id={track.id}
      onDragOver={(event) => onDragOver(event, track.id)}
      onDragLeave={onDragLeave}
      onDrop={(event) => onDrop(event, track.id)}
      className={cn(
        "relative border-b border-border/60",
        track.locked === true && "bg-[repeating-linear-gradient(135deg,transparent_0_8px,var(--color-muted)_8px_10px)]",
        dropAt !== null && "bg-primary/5",
      )}
      style={{ height: LANE_PX }}
    >
      {clips.map((clip) => (
        <Clip
          key={clip.id}
          clip={clip}
          kind={track.kind ?? "other"}
          selected={selection.has(clip.id)}
          tabbable={clip.id === focusId}
          shown={preview?.shown.get(clip.id)}
          refused={preview?.refused ?? false}
          quiet={quiet}
          locked={track.locked === true}
          keysId={keysId}
          lengthMs={lengthMs}
          labels={labels}
        />
      ))}
      {ghosts.map((ghost) => (
        <Ghost key={`${ghost.change}:${ghost.clip.id}`} ghost={ghost} lengthMs={lengthMs} labels={labels} />
      ))}
      {dropAt !== null && (
        <div
          className="pointer-events-none absolute inset-y-0 w-0.5 bg-primary"
          style={{ left: share(dropAt, lengthMs) }}
        />
      )}
    </div>
  );
});

const TrackHeader = memo(function TrackHeader({
  track,
  labels,
  onChange,
}: {
  readonly track: TimelineTrack;
  readonly labels: TimelineLabels;
  readonly onChange: (trackId: string, change: TrackChange, label: string) => void;
}) {
  return (
    <div
      role="group"
      aria-label={track.label}
      className="flex items-center gap-1 border-b border-border/60 px-2"
      style={{ height: LANE_PX }}
    >
      <span className="min-w-0 flex-1 truncate text-xs font-medium">{track.label}</span>
      <ToggleButton
        size="icon"
        className="size-7"
        label={labels.mute}
        pressed={track.muted === true}
        onPressedChange={(muted) => onChange(track.id, { muted }, labels.mute)}
      >
        <VolumeXIcon className="size-3.5" />
      </ToggleButton>
      <ToggleButton
        size="icon"
        className="size-7"
        label={labels.solo}
        pressed={track.solo === true}
        onPressedChange={(solo) => onChange(track.id, { solo }, labels.solo)}
      >
        <HeadphonesIcon className="size-3.5" />
      </ToggleButton>
      <ToggleButton
        size="icon"
        className="size-7"
        label={labels.lock}
        pressed={track.locked === true}
        onPressedChange={(locked) => onChange(track.id, { locked }, labels.lock)}
      >
        <LockIcon className="size-3.5" />
      </ToggleButton>
    </div>
  );
});

const Ruler = memo(function Ruler({
  viewport,
  onPointerDown,
}: {
  readonly viewport: ViewportStore;
  readonly onPointerDown: (event: PointerEvent<HTMLDivElement>) => void;
}) {
  const { scale, scrollLeft, width } = useSyncExternalStore(viewport.subscribe, viewport.get);
  const step = rulerStep(scale);
  const perMs = scale / 1000;
  const ticks = rulerTicks(scrollLeft / perMs - step.majorMs, (scrollLeft + width) / perMs + step.majorMs, step);
  return (
    <div
      aria-hidden
      className="relative h-7 cursor-pointer touch-none border-b border-border select-none"
      onPointerDown={onPointerDown}
    >
      {ticks.map((tick) => (
        <div
          key={tick.timeMs}
          className={cn("absolute bottom-0 border-l border-border", tick.major ? "h-3" : "h-1.5")}
          style={{ left: tick.timeMs * perMs }}
        >
          {tick.major && (
            <span className="absolute bottom-3 left-1 text-[0.7rem] text-muted-foreground tabular-nums">
              {rulerLabel(tick.timeMs, step.majorMs)}
            </span>
          )}
        </div>
      ))}
    </div>
  );
});

function Timeline({
  store,
  clock = null,
  labels,
  proposal = null,
  onDropFiles,
  className,
}: {
  readonly store: TimelineStore;
  /** The clock of the player, which the playhead follows and a click on the ruler moves. */
  readonly clock?: MediaClock | null;
  readonly labels: TimelineLabels;
  /** Edits someone proposes, shown as ghosts until the application accepts them with applyProposal. */
  readonly proposal?: TimelineProposal | null;
  /** Files dropped on a track; the application makes clips of them, with insertClips. */
  readonly onDropFiles?: (files: File[], at: TimelineDrop) => void;
  readonly className?: string;
}) {
  const state = useSyncExternalStore(store.subscribe, store.getState);
  const { project, selection, undoLabel, redoLabel } = state;
  const viewRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const playheadRef = useRef<HTMLDivElement>(null);
  const [viewport] = useState(() => createViewport({ scale: 100, scrollLeft: 0, width: 0 }));
  const hovered = useRef<HTMLElement | null>(null);
  const [snapping, setSnapping] = useState(true);
  const snappingRef = useRef(snapping);
  snappingRef.current = snapping;
  const [preview, setPreview] = useState<Preview | null>(null);
  const drag = useRef<Drag | null>(null);
  const [focusId, setFocusId] = useState<string | null>(null);
  const focusWanted = useRef(false);
  const clipboard = useRef<TimelineClipboard | null>(null);
  const cursor = useRef(0);
  const [drop, setDrop] = useState<TimelineDrop | null>(null);
  const [message, setMessage] = useState({ id: 0, text: "" });
  const keysId = useId();
  const latest = useRef({ project, onDropFiles });
  latest.current = { project, onDropFiles };

  const announce = useCallback((text: string) => setMessage((last) => ({ id: last.id + 1, text })), []);
  const now = useCallback(() => (clock === null ? cursor.current : clock.getState().timeMs), [clock]);

  /** Keeps an edit in the history and says how it went. */
  const commit = useCallback(
    (edit: TimelineEdit, label: string) => {
      const result = store.apply(edit, label);
      if (!result.ok) announce(labels.refused(result.reason));
      else if (result.project !== project) announce(labels.done(label));
      return result;
    },
    [store, labels, announce, project],
  );

  const onTrackChange = useCallback(
    (trackId: string, change: TrackChange, label: string) => {
      store.apply(setTrack(store.getState().project, trackId, change), label);
    },
    [store],
  );

  const selected = useMemo(() => new Set(selection), [selection]);
  const byTrack = useMemo(() => {
    const groups = new Map<string, TimelineClip[]>(project.tracks.map((track) => [track.id, []]));
    for (const clip of project.clips) groups.get(clip.trackId)?.push(clip);
    return groups;
  }, [project]);
  const ghostsByTrack = useMemo(() => {
    const groups = new Map<string, TimelineGhost[]>();
    if (proposal === null) return groups;
    for (const ghost of ghostsOf(project, proposal)) {
      const list = groups.get(ghost.clip.trackId) ?? [];
      list.push(ghost);
      groups.set(ghost.clip.trackId, list);
    }
    return groups;
  }, [project, proposal]);
  const lengthMs = Math.max(projectEnd(project), clock?.getState().durationMs ?? 0) + TAIL_MS;
  const lengthRef = useRef(lengthMs);
  lengthRef.current = lengthMs;
  const tabbable =
    focusId !== null && project.clips.some((clip) => clip.id === focusId)
      ? focusId
      : (selection[0] ?? project.clips[0]?.id ?? null);

  /**
   * Changes the zoom, keeping the time under a point of the view, or under its
   * middle, in place. The zoom only sets the width of the content, where the
   * clips sit in percents: only the ruler renders again. It never goes below
   * the scale at which the timeline fills the view.
   */
  const zoomTo = useCallback(
    (wanted: number, anchorPx?: number) => {
      const element = viewRef.current;
      const content = contentRef.current;
      if (element === null || content === null) return;
      const from = viewport.get().scale;
      const next = Math.min(MAX_SCALE, Math.max(wanted, (element.clientWidth * 1000) / lengthRef.current));
      const scroll = scrollForZoom(element.scrollLeft, anchorPx ?? element.clientWidth / 2, from, next);
      content.style.width = `${(lengthRef.current * next) / 1000}px`;
      element.scrollLeft = scroll;
      viewport.set({ scale: next, scrollLeft: element.scrollLeft, width: element.clientWidth });
    },
    [viewport],
  );

  const fit = useCallback(() => {
    const element = viewRef.current;
    if (element === null) return;
    zoomTo(fitScale(lengthMs - TAIL_MS, element.clientWidth - 16), 0);
    element.scrollLeft = 0;
    viewport.set({ scrollLeft: 0 });
  }, [lengthMs, viewport, zoomTo]);

  // A first zoom that shows the whole project, then the same zoom as the view's width changes.
  useLayoutEffect(() => {
    const element = viewRef.current;
    if (element === null) return;
    zoomTo(fitScale(projectEnd(store.getState().project), element.clientWidth - 16), 0);
    const observer = new ResizeObserver(() => zoomTo(viewport.get().scale, 0));
    observer.observe(element);
    return () => observer.disconnect();
  }, [store, viewport, zoomTo]);

  // An edit that changes the length changes the width the scale gives.
  useLayoutEffect(() => {
    zoomTo(viewport.get().scale, 0);
  }, [lengthMs, viewport, zoomTo]);

  // Ctrl and the wheel zoom around the pointer; the listener must not be passive to keep the page from zooming.
  useEffect(() => {
    const element = viewRef.current;
    if (element === null) return;
    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      const steps = -event.deltaY / (event.deltaMode === 1 ? 3 : 100);
      zoomTo(zoomBy(viewport.get().scale, steps), event.clientX - element.getBoundingClientRect().left);
    };
    element.addEventListener("wheel", onWheel, { passive: false });
    return () => element.removeEventListener("wheel", onWheel);
  }, [viewport, zoomTo]);

  // The playhead follows the clock without rendering the timeline again, and the view pages along while it plays.
  useEffect(() => {
    const line = playheadRef.current;
    if (line === null) return;
    const place = (timeMs: number, playing: boolean) => {
      line.style.setProperty("--at", String(timeMs));
      const element = viewRef.current;
      if (!playing || element === null || drag.current?.active === true) return;
      const x = (timeMs * viewport.get().scale) / 1000;
      if (x > element.scrollLeft + element.clientWidth - 24 || x < element.scrollLeft)
        element.scrollLeft = x - element.clientWidth * 0.1;
    };
    if (clock === null) {
      place(cursor.current, false);
      return;
    }
    const first = clock.getState();
    place(first.timeMs, false);
    return clock.subscribe((next) => place(next.timeMs, next.playing));
  }, [clock, viewport]);

  useEffect(() => {
    if (!focusWanted.current || tabbable === null) return;
    focusWanted.current = false;
    contentRef.current?.querySelector<HTMLElement>(`[data-clip-id="${CSS.escape(tabbable)}"]`)?.focus();
  }, [tabbable]);

  const timeAt = useCallback(
    (clientX: number) => {
      const content = contentRef.current;
      if (content === null) return 0;
      return Math.max(0, ((clientX - content.getBoundingClientRect().left) * 1000) / viewport.get().scale);
    },
    [viewport],
  );

  const seek = (timeMs: number) => {
    if (clock === null) {
      cursor.current = timeMs;
      playheadRef.current?.style.setProperty("--at", String(timeMs));
    } else clock.seek(timeMs);
  };

  /** Works out where the dragged clips go, from the pointer and the scroll. */
  const follow = (current: Drag) => {
    const element = viewRef.current;
    if (element === null) return;
    const perMs = viewport.get().scale / 1000;
    let delta = (current.lastX - current.x + element.scrollLeft - current.scroll) / perMs;
    const threshold = SNAP_PX / perMs;
    const snapOn = snappingRef.current && !current.free;
    const base = current.project;
    const picked = base.clips.filter((clip) => current.ids.includes(clip.id));
    const shown = new Map<string, Shown>();
    let snapMs: number | null = null;
    let edit: TimelineEdit;
    if (current.mode === "move") {
      if (snapOn) {
        const snap = snapShift(
          current.points,
          picked.flatMap((clip) => [clip.startMs + delta, clipEnd(clip) + delta]),
          threshold,
        );
        if (snap !== null) {
          delta += snap.shiftMs;
          snapMs = snap.atMs;
        }
      }
      const rows = Math.round((current.lastY - current.y) / LANE_PX);
      edit = moveClips(base, current.ids, delta, rows);
      const rowOf = new Map(base.tracks.map((track, row) => [track.id, row]));
      if (edit.ok) {
        for (const clip of edit.project.clips) {
          const before = picked.find((candidate) => candidate.id === clip.id);
          if (before !== undefined) {
            shown.set(clip.id, {
              startMs: clip.startMs,
              durationMs: clip.durationMs,
              rows: (rowOf.get(clip.trackId) ?? 0) - (rowOf.get(before.trackId) ?? 0),
            });
          }
        }
      } else {
        const earliest = Math.min(...picked.map((clip) => clip.startMs));
        const used = picked.map((clip) => rowOf.get(clip.trackId) ?? 0);
        const shift = Math.min(Math.max(rows, -Math.min(...used)), base.tracks.length - 1 - Math.max(...used));
        const moved = Math.max(Math.round(delta), -earliest);
        for (const clip of picked)
          shown.set(clip.id, { startMs: clip.startMs + moved, durationMs: clip.durationMs, rows: shift });
      }
    } else {
      const clip = picked[0];
      if (clip === undefined) return;
      let time = (current.mode === "start" ? clip.startMs : clipEnd(clip)) + delta;
      if (snapOn) {
        const snap = snapShift(current.points, [time], threshold);
        if (snap !== null) {
          time += snap.shiftMs;
          snapMs = snap.atMs;
        }
      }
      edit = trimClip(base, clip.id, current.mode, time);
      const after = edit.ok ? (edit.project.clips.find((candidate) => candidate.id === clip.id) ?? clip) : clip;
      shown.set(clip.id, { startMs: after.startMs, durationMs: after.durationMs, rows: 0 });
    }
    current.edit = edit;
    setPreview({ shown, refused: !edit.ok, snapMs });
  };

  // While a drag nears an edge of the view, the view scrolls and the drag follows.
  const dragging = preview !== null;
  useEffect(() => {
    if (!dragging) return;
    let frame = 0;
    const tick = () => {
      const current = drag.current;
      const element = viewRef.current;
      if (current === null || !current.active || element === null) return;
      const box = element.getBoundingClientRect();
      const step = edgeScroll(current.lastX, box.left, box.right);
      if (step !== 0) {
        const before = element.scrollLeft;
        element.scrollLeft += step;
        if (element.scrollLeft !== before) follow(current);
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
    // The loop reads the drag from its ref: it only starts and stops with a drag.
  }, [dragging]);

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    const target = event.target as HTMLElement;
    const element = target.closest<HTMLElement>("[data-clip-id]");
    const id = element?.dataset.clipId;
    if (id === undefined) {
      if (!event.ctrlKey && !event.metaKey && !event.shiftKey) store.select([]);
      return;
    }
    const additive = event.ctrlKey || event.metaKey || event.shiftKey;
    let ids: ReadonlyArray<string> = selection;
    if (event.ctrlKey || event.metaKey)
      ids = selected.has(id) ? selection.filter((other) => other !== id) : [...selection, id];
    else if (event.shiftKey) ids = selected.has(id) ? selection : [...selection, id];
    else if (!selected.has(id)) ids = [id];
    store.select(ids);
    setFocusId(id);
    if (additive && !ids.includes(id)) return;
    const mode = (element === null ? null : edgeAt(element, event.clientX)) ?? "move";
    const base = store.getState().project;
    const moving = mode === "move" ? ids : [id];
    drag.current = {
      mode,
      ids: moving,
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      scroll: viewRef.current?.scrollLeft ?? 0,
      project: base,
      points: snapPoints(base, new Set(moving), clock === null ? [cursor.current] : [clock.getState().timeMs]),
      active: false,
      lastX: event.clientX,
      lastY: event.clientY,
      free: event.altKey,
      edit: null,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const current = drag.current;
    if (current === null) {
      // Over the edge of a clip, the pointer shows that a drag trims it.
      const element = (event.target as HTMLElement).closest<HTMLElement>("[data-clip-id]");
      if (hovered.current !== null && hovered.current !== element) hovered.current.style.cursor = "";
      hovered.current = element;
      if (element !== null && element.dataset.locked === undefined)
        element.style.cursor = edgeAt(element, event.clientX) === null ? "" : "ew-resize";
      return;
    }
    if (current.pointerId !== event.pointerId) return;
    current.lastX = event.clientX;
    current.lastY = event.clientY;
    current.free = event.altKey;
    if (!current.active && Math.hypot(event.clientX - current.x, event.clientY - current.y) < DRAG_PX) return;
    current.active = true;
    follow(current);
  };

  const endDrag = (event: PointerEvent<HTMLDivElement>, keep: boolean) => {
    const current = drag.current;
    if (current === null || current.pointerId !== event.pointerId) return;
    drag.current = null;
    setPreview(null);
    if (keep && current.active && current.edit !== null)
      commit(current.edit, current.mode === "move" ? labels.move : labels.trim);
  };

  const onRulerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.stopPropagation();
    const ruler = event.currentTarget;
    seek(timeAt(event.clientX));
    ruler.setPointerCapture(event.pointerId);
    const move = (next: globalThis.PointerEvent) => seek(timeAt(next.clientX));
    const up = () => {
      ruler.removeEventListener("pointermove", move);
      ruler.removeEventListener("pointerup", up);
      ruler.removeEventListener("pointercancel", up);
    };
    ruler.addEventListener("pointermove", move);
    ruler.addEventListener("pointerup", up);
    ruler.addEventListener("pointercancel", up);
  };

  // Drops are read through a ref, so that the lanes keep the same handlers.
  const accepts = useCallback(
    (event: DragEvent<HTMLDivElement>, trackId: string) =>
      latest.current.onDropFiles !== undefined &&
      event.dataTransfer.types.includes("Files") &&
      latest.current.project.tracks.find((track) => track.id === trackId)?.locked !== true,
    [],
  );

  const onDragOver = useCallback(
    (event: DragEvent<HTMLDivElement>, trackId: string) => {
      if (!accepts(event, trackId)) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = "copy";
      const timeMs = Math.round(timeAt(event.clientX));
      setDrop((last) => (last?.trackId === trackId && last.timeMs === timeMs ? last : { trackId, timeMs }));
    },
    [accepts, timeAt],
  );
  const onDragLeave = useCallback(() => setDrop(null), []);
  const onDrop = useCallback(
    (event: DragEvent<HTMLDivElement>, trackId: string) => {
      if (!accepts(event, trackId)) return;
      event.preventDefault();
      setDrop(null);
      latest.current.onDropFiles?.([...event.dataTransfer.files], {
        trackId,
        timeMs: Math.round(timeAt(event.clientX)),
      });
    },
    [accepts, timeAt],
  );

  const undo = () => {
    const label = store.undo();
    if (label !== null) announce(labels.undone(label));
  };
  const redo = () => {
    const label = store.redo();
    if (label !== null) announce(labels.redone(label));
  };
  const split = () => commit(splitClips(project, now(), selection.length > 0 ? selection : undefined), labels.split);
  const remove = () => commit(removeClips(project, selection), labels.remove);
  const goTo = (id: string | null, extend: boolean) => {
    if (id === null) return;
    focusWanted.current = true;
    setFocusId(id);
    store.select(extend ? [...selection.filter((other) => other !== id), id] : [id]);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.defaultPrevented || ownsKey(event.target, event.key)) return;
    const mod = event.ctrlKey || event.metaKey;
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    const current = tabbable;
    const steps: Record<string, ClipStep> = {
      ArrowLeft: "previous",
      ArrowRight: "next",
      ArrowUp: "up",
      ArrowDown: "down",
      Home: "first",
      End: "last",
    };
    const fps = clock?.getState().fps ?? null;
    let handled = true;
    if (mod && key === "z") {
      if (event.shiftKey) redo();
      else undo();
    } else if (mod && key === "y") redo();
    else if (mod && key === "a") store.select(project.clips.map((clip) => clip.id));
    else if (mod && (key === "c" || key === "x")) {
      const board = copyClips(project, selection);
      if (board === null) return;
      clipboard.current = board;
      if (key === "x") commit(removeClips(project, selection), labels.cut);
      else announce(labels.copied(board.clips.length));
    } else if (mod && key === "v") {
      const board = clipboard.current;
      const clip = project.clips.find((candidate) => candidate.id === current);
      const trackId = clip?.trackId ?? project.tracks.find((track) => track.locked !== true)?.id;
      if (board === null || trackId === undefined) return;
      const edit = commit(pasteClips(project, board, now(), trackId), labels.paste);
      if (edit.ok && edit.selection?.[0] !== undefined) {
        focusWanted.current = true;
        setFocusId(edit.selection[0]);
      }
    } else if (mod) handled = false;
    else if (event.altKey && (key === "ArrowLeft" || key === "ArrowRight")) {
      const step = event.shiftKey ? 1000 : fps === null ? 100 : 1000 / fps;
      commit(moveClips(project, selection, key === "ArrowLeft" ? -step : step), labels.move);
    } else if (event.altKey && (key === "ArrowUp" || key === "ArrowDown")) {
      commit(moveClips(project, selection, 0, key === "ArrowUp" ? -1 : 1), labels.move);
    } else if (steps[key] !== undefined && !event.altKey) {
      // Arrows lead from clip to clip; elsewhere in the timeline, they are left to the player.
      const from = (event.target as HTMLElement).closest<HTMLElement>("[data-clip-id]")?.dataset.clipId;
      if (from === undefined) return;
      goTo(clipBeside(project, from, steps[key]), event.shiftKey);
    } else if (key === "Delete" || key === "Backspace") remove();
    else if (key === "s") split();
    else if (key === "q" || key === "w") {
      const ids = selection.length > 0 ? selection : current === null ? [] : [current];
      for (const id of ids)
        commit(trimClip(store.getState().project, id, key === "q" ? "start" : "end", now()), labels.trim);
    } else if (key === "+" || key === "=") zoomTo(zoomBy(viewport.get().scale, 1));
    else if (key === "-") zoomTo(zoomBy(viewport.get().scale, -1));
    else if (key === "n") setSnapping((on) => !on);
    else if (key === "Escape" && selection.length > 0) store.select([]);
    else handled = false;
    if (handled) event.preventDefault();
  };

  return (
    <div
      role="group"
      aria-label={labels.timeline}
      onKeyDown={onKeyDown}
      className={cn("grid min-w-0 rounded-lg border bg-card text-card-foreground", className)}
    >
      <div className="flex flex-wrap items-center gap-1 border-b p-1.5">
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={labels.undo}
          title={undoLabel ?? undefined}
          disabled={undoLabel === null}
          onClick={undo}
        >
          <Undo2Icon />
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={labels.redo}
          title={redoLabel ?? undefined}
          disabled={redoLabel === null}
          onClick={redo}
        >
          <Redo2Icon />
        </Button>
        <Button variant="ghost" size="icon-sm" aria-label={labels.split} onClick={split}>
          <ScissorsIcon />
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={labels.remove}
          disabled={selection.length === 0}
          onClick={remove}
        >
          <Trash2Icon />
        </Button>
        <ToggleButton
          size="icon"
          className="size-7"
          label={labels.snap}
          pressed={snapping}
          onPressedChange={setSnapping}
        >
          <MagnetIcon className="size-4" />
        </ToggleButton>
        <span className="flex-1" />
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={labels.zoomOut}
          onClick={() => zoomTo(zoomBy(viewport.get().scale, -1))}
        >
          <ZoomOutIcon />
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={labels.zoomIn}
          onClick={() => zoomTo(zoomBy(viewport.get().scale, 1))}
        >
          <ZoomInIcon />
        </Button>
        <Button variant="ghost" size="icon-sm" aria-label={labels.fit} onClick={fit}>
          <MoveHorizontalIcon />
        </Button>
      </div>
      <div className="flex min-w-0">
        <div className="w-40 shrink-0 border-r">
          <div className="h-7 border-b" />
          {project.tracks.map((track) => (
            <TrackHeader key={track.id} track={track} labels={labels} onChange={onTrackChange} />
          ))}
        </div>
        <div
          ref={viewRef}
          className="relative min-w-0 flex-1 overflow-x-auto overflow-y-hidden"
          onScroll={(event) => {
            const element = event.currentTarget;
            viewport.set({ scrollLeft: element.scrollLeft, width: element.clientWidth });
          }}
        >
          <div
            ref={contentRef}
            className="relative"

            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={(event) => endDrag(event, true)}
            onPointerCancel={(event) => endDrag(event, false)}
            onLostPointerCapture={(event) => endDrag(event, true)}
          >
            <Ruler viewport={viewport} onPointerDown={onRulerDown} />
            {project.tracks.map((track) => (
              <Lane
                key={track.id}
                track={track}
                clips={byTrack.get(track.id) ?? NONE}
                ghosts={ghostsByTrack.get(track.id) ?? NONE}
                selection={selected}
                focusId={tabbable}
                preview={preview}
                quiet={!isAudible(project, track.id)}
                dropAt={drop?.trackId === track.id ? drop.timeMs : null}
                keysId={keysId}
                lengthMs={lengthMs}
                labels={labels}
                onDragOver={onDragOver}
                onDragLeave={onDragLeave}
                onDrop={onDrop}
              />
            ))}
            {preview?.snapMs != null && (
              <div
                className="pointer-events-none absolute inset-y-0 z-30 w-px bg-warning"
                style={{ left: share(preview.snapMs, lengthMs) }}
              />
            )}
            <div
              ref={playheadRef}
              aria-hidden
              className="pointer-events-none absolute inset-y-0 z-30 w-0.5 -translate-x-1/2 bg-destructive"
              style={{ left: `calc(var(--at, 0) * 100% / ${lengthMs})` }}
            />
          </div>
        </div>
      </div>
      <p id={keysId} className="sr-only">
        {labels.keys}
      </p>
      <div aria-live="polite" className="sr-only">
        {message.text !== "" && <span key={message.id}>{message.text}</span>}
      </div>
    </div>
  );
}

export { Timeline };
