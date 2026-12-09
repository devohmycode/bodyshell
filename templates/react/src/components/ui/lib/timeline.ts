// The tracks and clips of a multitrack timeline, and the edits made to them:
// move, trim, split, remove, paste, mute, solo and lock. An edit gives a new
// project, or the reason it was refused, so that a history can undo it. Times
// are milliseconds from the start, as on the media clock. Snapping, zoom, the
// ruler and the edits someone proposes are here too. Pure: no DOM, no framework.

/** What a track holds; it only changes how its clips look. */
export type TrackKind = "video" | "audio" | "text";

/** A row of the timeline. */
export interface TimelineTrack {
  readonly id: string;
  readonly label: string;
  readonly kind?: TrackKind;
  /** Silent: the player leaves it out. */
  readonly muted?: boolean;
  /** When any track is solo, only the solo tracks play. */
  readonly solo?: boolean;
  /** Its clips cannot be edited, and no clip may come onto it. */
  readonly locked?: boolean;
}

/** A piece of media placed on a track. */
export interface TimelineClip {
  readonly id: string;
  readonly trackId: string;
  readonly label: string;
  /** Where the clip starts on the timeline. */
  readonly startMs: number;
  readonly durationMs: number;
  /** Where the clip starts in its source media; 0 when omitted. */
  readonly sourceStartMs?: number;
  /** The length of the source media, which a trim never reaches past. Omitted for a clip without one, such as a title. */
  readonly sourceDurationMs?: number;
  /** What the application keeps with the clip, such as a file or a generation. The timeline never reads it. */
  readonly source?: string;
}

/** The tracks, from the top, and every clip. */
export interface TimelineProject {
  readonly tracks: ReadonlyArray<TimelineTrack>;
  readonly clips: ReadonlyArray<TimelineClip>;
}

/** Why an edit was refused: a locked track, clips that would overlap on a track, or nothing to edit. */
export type EditRefusal = "locked" | "overlap" | "missing";

/** A project an edit gave, and the clips to select after it. */
export interface EditDone {
  readonly ok: true;
  readonly project: TimelineProject;
  readonly selection?: ReadonlyArray<string>;
}

/** An edit refused, and the clip that stopped it when there is one. */
export interface EditRefused {
  readonly ok: false;
  readonly reason: EditRefusal;
  readonly clipId?: string;
}

/** What an edit gives: the same project when nothing changes. */
export type TimelineEdit = EditDone | EditRefused;

/** The shortest clip a trim or a split leaves. */
export const MIN_CLIP_MS = 100;

const refuse = (reason: EditRefusal, clipId?: string): EditRefused =>
  clipId === undefined ? { ok: false, reason } : { ok: false, reason, clipId };

/** Where a clip ends on the timeline. */
export function clipEnd(clip: TimelineClip): number {
  return clip.startMs + clip.durationMs;
}

/** Where the last clip ends. */
export function projectEnd(project: TimelineProject): number {
  let end = 0;
  for (const clip of project.clips) end = Math.max(end, clipEnd(clip));
  return end;
}

const byStart = (a: TimelineClip, b: TimelineClip) => a.startMs - b.startMs || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

/** The clips of a track, from the earliest. */
export function clipsOn(project: TimelineProject, trackId: string): TimelineClip[] {
  return project.clips.filter((clip) => clip.trackId === trackId).sort(byStart);
}

/** The place of each track, from 0 at the top. */
export function trackRows(project: TimelineProject): Map<string, number> {
  return new Map(project.tracks.map((track, row) => [track.id, row]));
}

/** Whether a track is locked; a track that does not exist counts as locked. */
export function isLocked(project: TimelineProject, trackId: string): boolean {
  const track = project.tracks.find((candidate) => candidate.id === trackId);
  return track === undefined || track.locked === true;
}

/** Whether a track plays: not muted, and solo when any track is. */
export function isAudible(project: TimelineProject, trackId: string): boolean {
  const track = project.tracks.find((candidate) => candidate.id === trackId);
  if (track === undefined || track.muted === true) return false;
  return track.solo === true || !project.tracks.some((candidate) => candidate.solo === true);
}

/**
 * The id of a clip that overlaps another on its track, or null. Of the two,
 * the one that did not change is named, so that it can be pointed at.
 */
export function overlapIn(clips: ReadonlyArray<TimelineClip>, changed: ReadonlySet<string>): string | null {
  const sorted = [...clips].sort((a, b) => (a.trackId < b.trackId ? -1 : a.trackId > b.trackId ? 1 : byStart(a, b)));
  for (let index = 1; index < sorted.length; index += 1) {
    const before = sorted[index - 1];
    const clip = sorted[index];
    if (before === undefined || clip === undefined) continue;
    if (before.trackId === clip.trackId && clip.startMs < clipEnd(before))
      return changed.has(clip.id) ? before.id : clip.id;
  }
  return null;
}

/** An id that no clip has yet: `base`, else `base-2`, `base-3` and so on. */
export function freshId(taken: ReadonlySet<string>, base: string): string {
  if (!taken.has(base)) return base;
  for (let count = 2; ; count += 1) {
    const id = `${base}-${count}`;
    if (!taken.has(id)) return id;
  }
}

const hasSource = (clip: TimelineClip) => clip.sourceStartMs !== undefined || clip.sourceDurationMs !== undefined;

/** The clip with its source start shifted along with a new start, when it has a source. */
function withStart(clip: TimelineClip, startMs: number, durationMs: number): TimelineClip {
  if (!hasSource(clip)) return { ...clip, startMs, durationMs };
  return { ...clip, startMs, durationMs, sourceStartMs: (clip.sourceStartMs ?? 0) + startMs - clip.startMs };
}

/**
 * Moves clips by a time and by a number of tracks, keeping their spacing.
 * They stop at the start of the timeline and at the first and last tracks;
 * a locked track or an overlap refuses the move.
 */
export function moveClips(
  project: TimelineProject,
  ids: ReadonlyArray<string>,
  deltaMs: number,
  trackShift = 0,
): TimelineEdit {
  const moving = new Set(ids);
  const rows = trackRows(project);
  const picked = project.clips.filter((clip) => moving.has(clip.id));
  if (picked.length === 0 || picked.some((clip) => !rows.has(clip.trackId))) return refuse("missing");
  const earliest = Math.min(...picked.map((clip) => clip.startMs));
  const delta = Math.max(Math.round(deltaMs), -earliest);
  const used = picked.map((clip) => rows.get(clip.trackId) ?? 0);
  const shift = Math.min(
    Math.max(Math.round(trackShift), -Math.min(...used)),
    project.tracks.length - 1 - Math.max(...used),
  );
  if (delta === 0 && shift === 0) return { ok: true, project, selection: ids };
  const destination = (clip: TimelineClip) => project.tracks[(rows.get(clip.trackId) ?? 0) + shift];
  const stuck = picked.find((clip) => isLocked(project, clip.trackId) || destination(clip)?.locked === true);
  if (stuck !== undefined) return refuse("locked", stuck.id);
  const clips = project.clips.map((clip) =>
    moving.has(clip.id)
      ? { ...clip, startMs: clip.startMs + delta, trackId: destination(clip)?.id ?? clip.trackId }
      : clip,
  );
  const hit = overlapIn(clips, moving);
  if (hit !== null) return refuse("overlap", hit);
  return { ok: true, project: { ...project, clips }, selection: ids };
}

/** Where the clips around a clip on its track end and start: the room it has to grow. */
function roomAround(project: TimelineProject, clip: TimelineClip): { readonly before: number; readonly after: number } {
  let before = 0;
  let after = Number.POSITIVE_INFINITY;
  for (const other of project.clips) {
    if (other.trackId !== clip.trackId || other.id === clip.id) continue;
    if (other.startMs < clip.startMs) before = Math.max(before, clipEnd(other));
    else after = Math.min(after, other.startMs);
  }
  return { before, after };
}

/**
 * Moves an edge of a clip to a time. The edge stops at the clips beside, at
 * the start of the timeline, at the ends of the source and before the clip
 * gets shorter than `minMs`; the same project comes back when it cannot move.
 */
export function trimClip(
  project: TimelineProject,
  id: string,
  edge: "start" | "end",
  timeMs: number,
  minMs = MIN_CLIP_MS,
): TimelineEdit {
  const clip = project.clips.find((candidate) => candidate.id === id);
  if (clip === undefined) return refuse("missing");
  if (isLocked(project, clip.trackId)) return refuse("locked", clip.id);
  const { before, after } = roomAround(project, clip);
  const end = clipEnd(clip);
  const sourceStart = clip.sourceStartMs ?? 0;
  let next: TimelineClip;
  if (edge === "start") {
    const lowest = Math.max(before, hasSource(clip) ? clip.startMs - sourceStart : 0);
    const highest = end - minMs;
    const start = Math.min(Math.max(Math.round(timeMs), lowest), highest);
    if (start < lowest || start === clip.startMs) return { ok: true, project };
    next = withStart(clip, start, end - start);
  } else {
    const source =
      clip.sourceDurationMs === undefined
        ? Number.POSITIVE_INFINITY
        : clip.startMs + clip.sourceDurationMs - sourceStart;
    const lowest = clip.startMs + minMs;
    const highest = Math.min(after, source);
    const stop = Math.min(Math.max(Math.round(timeMs), lowest), highest);
    if (stop < lowest || stop === end) return { ok: true, project };
    next = { ...clip, durationMs: stop - clip.startMs };
  }
  return {
    ok: true,
    project: { ...project, clips: project.clips.map((candidate) => (candidate.id === id ? next : candidate)) },
  };
}

/**
 * Cuts clips in two at a time: the clips named, or every clip under that time
 * on a track that is not locked. The second halves get new ids and are
 * selected. A clip too close to an edge of the cut is left whole.
 */
export function splitClips(
  project: TimelineProject,
  timeMs: number,
  ids?: ReadonlyArray<string>,
  minMs = MIN_CLIP_MS,
): TimelineEdit {
  const at = Math.round(timeMs);
  const named = ids !== undefined && ids.length > 0 ? new Set(ids) : null;
  const under = project.clips.filter(
    (clip) => (named === null || named.has(clip.id)) && clip.startMs + minMs <= at && at <= clipEnd(clip) - minMs,
  );
  if (under.length === 0) return refuse("missing");
  const free = under.filter((clip) => !isLocked(project, clip.trackId));
  if (free.length === 0 || (named !== null && free.length < under.length)) {
    return refuse("locked", under.find((clip) => isLocked(project, clip.trackId))?.id);
  }
  const cut = new Set(free.map((clip) => clip.id));
  const taken = new Set(project.clips.map((clip) => clip.id));
  const added: string[] = [];
  const clips = project.clips.flatMap((clip) => {
    if (!cut.has(clip.id)) return [clip];
    const second = { ...withStart(clip, at, clipEnd(clip) - at), id: freshId(taken, clip.id) };
    taken.add(second.id);
    added.push(second.id);
    return [{ ...clip, durationMs: at - clip.startMs }, second];
  });
  return { ok: true, project: { ...project, clips }, selection: added };
}

/** Takes clips away; a clip on a locked track refuses it. */
export function removeClips(project: TimelineProject, ids: ReadonlyArray<string>): TimelineEdit {
  const gone = new Set(ids);
  const picked = project.clips.filter((clip) => gone.has(clip.id));
  if (picked.length === 0) return refuse("missing");
  const stuck = picked.find((clip) => isLocked(project, clip.trackId));
  if (stuck !== undefined) return refuse("locked", stuck.id);
  return {
    ok: true,
    project: { ...project, clips: project.clips.filter((clip) => !gone.has(clip.id)) },
    selection: [],
  };
}

/**
 * Adds clips, such as those made from a dropped file. An id already taken
 * gets a new one. A missing track, a locked track or an overlap refuses them.
 */
export function insertClips(project: TimelineProject, clips: ReadonlyArray<TimelineClip>): TimelineEdit {
  if (clips.length === 0) return refuse("missing");
  const rows = trackRows(project);
  const taken = new Set(project.clips.map((clip) => clip.id));
  const added: TimelineClip[] = [];
  for (const clip of clips) {
    if (!rows.has(clip.trackId)) return refuse("missing");
    if (isLocked(project, clip.trackId)) return refuse("locked");
    const id = freshId(taken, clip.id);
    taken.add(id);
    added.push({
      ...clip,
      id,
      startMs: Math.max(0, Math.round(clip.startMs)),
      durationMs: Math.max(1, Math.round(clip.durationMs)),
    });
  }
  const ids = added.map((clip) => clip.id);
  const next = [...project.clips, ...added];
  const hit = overlapIn(next, new Set(ids));
  if (hit !== null) return refuse("overlap", hit);
  return { ok: true, project: { ...project, clips: next }, selection: ids };
}

/** A copied clip, its start counted from the earliest copied and its track from the highest. */
export interface CopiedClip {
  readonly clip: TimelineClip;
  readonly row: number;
}

/** What copy keeps for paste. */
export interface TimelineClipboard {
  readonly clips: ReadonlyArray<CopiedClip>;
}

/** Keeps clips for a paste, or null when none of them exists. */
export function copyClips(project: TimelineProject, ids: ReadonlyArray<string>): TimelineClipboard | null {
  const wanted = new Set(ids);
  const rows = trackRows(project);
  const picked = project.clips.filter((clip) => wanted.has(clip.id) && rows.has(clip.trackId));
  if (picked.length === 0) return null;
  const earliest = Math.min(...picked.map((clip) => clip.startMs));
  const highest = Math.min(...picked.map((clip) => rows.get(clip.trackId) ?? 0));
  return {
    clips: picked.map((clip) => ({
      clip: { ...clip, startMs: clip.startMs - earliest },
      row: (rows.get(clip.trackId) ?? 0) - highest,
    })),
  };
}

/**
 * Puts copied clips back: the earliest at a time, the highest on a track.
 * They keep their spacing and their tracks relative to each other, rise when
 * they would go past the last track, and are selected.
 */
export function pasteClips(
  project: TimelineProject,
  clipboard: TimelineClipboard,
  atMs: number,
  trackId: string,
): TimelineEdit {
  const rows = trackRows(project);
  const target = rows.get(trackId);
  if (target === undefined || clipboard.clips.length === 0) return refuse("missing");
  const lowest = Math.max(...clipboard.clips.map((copied) => copied.row));
  const top = Math.min(target, project.tracks.length - 1 - lowest);
  if (top < 0) return refuse("missing");
  const at = Math.max(0, Math.round(atMs));
  return insertClips(
    project,
    clipboard.clips.map(({ clip, row }) => ({
      ...clip,
      trackId: project.tracks[top + row]?.id ?? trackId,
      startMs: at + clip.startMs,
    })),
  );
}

/** What can change on a track. */
export type TrackChange = Partial<Pick<TimelineTrack, "label" | "muted" | "solo" | "locked">>;

/** Changes a track: mute, solo, lock or its name. */
export function setTrack(project: TimelineProject, trackId: string, change: TrackChange): TimelineEdit {
  const track = project.tracks.find((candidate) => candidate.id === trackId);
  if (track === undefined) return refuse("missing");
  const keys = Object.keys(change) as Array<keyof TrackChange>;
  if (keys.every((key) => track[key] === change[key])) return { ok: true, project };
  return {
    ok: true,
    project: {
      ...project,
      tracks: project.tracks.map((candidate) => (candidate.id === trackId ? { ...track, ...change } : candidate)),
    },
  };
}

/** A way out of a clip with the keys: the clip before or after on its track, or the closest one on the track above or below. */
export type ClipStep = "previous" | "next" | "first" | "last" | "up" | "down";

/** The clip a key leads to, or null at an end. */
export function clipBeside(project: TimelineProject, clipId: string, step: ClipStep): string | null {
  const clip = project.clips.find((candidate) => candidate.id === clipId);
  if (clip === undefined) return null;
  const own = clipsOn(project, clip.trackId);
  const index = own.findIndex((candidate) => candidate.id === clipId);
  if (step === "previous") return own[index - 1]?.id ?? null;
  if (step === "next") return own[index + 1]?.id ?? null;
  if (step === "first") return own[0]?.id ?? null;
  if (step === "last") return own[own.length - 1]?.id ?? null;
  const rows = trackRows(project);
  const direction = step === "up" ? -1 : 1;
  for (let row = (rows.get(clip.trackId) ?? 0) + direction; row >= 0 && row < project.tracks.length; row += direction) {
    const track = project.tracks[row];
    if (track === undefined) break;
    const others = clipsOn(project, track.id);
    if (others.length === 0) continue;
    const distance = (other: TimelineClip) =>
      other.startMs <= clip.startMs && clip.startMs < clipEnd(other) ? 0 : Math.abs(other.startMs - clip.startMs);
    return others.reduce((best, other) => (distance(other) < distance(best) ? other : best)).id;
  }
  return null;
}

/** The times a dragged edge sticks to: the start, the edges of the other clips, and the times given, such as the playhead. */
export function snapPoints(
  project: TimelineProject,
  exclude: ReadonlySet<string>,
  extra: ReadonlyArray<number> = [],
): number[] {
  const points = new Set<number>([0, ...extra]);
  for (const clip of project.clips) {
    if (exclude.has(clip.id)) continue;
    points.add(clip.startMs);
    points.add(clipEnd(clip));
  }
  return [...points].sort((a, b) => a - b);
}

/** Where a dragged time snaps: the shift that brings it onto a point, and that point. */
export interface Snap {
  readonly shiftMs: number;
  readonly atMs: number;
}

/** The smallest shift that brings one of `times` onto a point within `thresholdMs`, or null. `points` are sorted. */
export function snapShift(
  points: ReadonlyArray<number>,
  times: ReadonlyArray<number>,
  thresholdMs: number,
): Snap | null {
  let best: Snap | null = null;
  for (const time of times) {
    let low = 0;
    let high = points.length;
    while (low < high) {
      const middle = (low + high) >> 1;
      if ((points[middle] ?? 0) < time) low = middle + 1;
      else high = middle;
    }
    for (const index of [low - 1, low]) {
      const point = points[index];
      if (point === undefined) continue;
      const shift = point - time;
      if (Math.abs(shift) <= thresholdMs && (best === null || Math.abs(shift) < Math.abs(best.shiftMs))) {
        best = { shiftMs: shift, atMs: point };
      }
    }
  }
  return best;
}

/** The zoom, in pixels per second of timeline: from ten minutes in 1 200 pixels to two pixels a millisecond. */
export const MIN_SCALE = 2;
export const MAX_SCALE = 2000;
/** What one step of zoom multiplies or divides the scale by. */
export const ZOOM_STEP = 1.25;

/** A scale kept within the zoom limits. */
export function clampScale(scale: number): number {
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale));
}

/** The scale after zooming in (positive) or out (negative) by a number of steps, which can be a fraction. */
export function zoomBy(scale: number, steps: number): number {
  return clampScale(scale * ZOOM_STEP ** steps);
}

/** The scroll that keeps the time under `anchorPx`, counted from the left of the view, in place when the scale changes. */
export function scrollForZoom(scrollPx: number, anchorPx: number, from: number, to: number): number {
  return Math.max(0, ((scrollPx + anchorPx) / from) * to - anchorPx);
}

/** The scale that shows a duration across a width; ten seconds when there is nothing yet. */
export function fitScale(durationMs: number, widthPx: number): number {
  return clampScale(durationMs > 0 ? (widthPx * 1000) / durationMs : widthPx / 10);
}

/** The time between two labelled ticks of the ruler, and between two small ones. */
export interface RulerStep {
  readonly majorMs: number;
  readonly minorMs: number;
}

// Labels every 10 ms at the closest zoom, every hour at the farthest.
const MAJORS = [
  10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10_000, 15_000, 30_000, 60_000, 120_000, 300_000, 600_000, 1_800_000,
  3_600_000,
];
const MINORS = [
  2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 5000, 10_000, 30_000, 60_000, 120_000, 300_000, 600_000,
];
const RULER_STEPS: ReadonlyArray<RulerStep> = MAJORS.map((majorMs, index) => ({
  majorMs,
  minorMs: MINORS[index] ?? majorMs,
}));
const LAST_STEP: RulerStep = { majorMs: 3_600_000, minorMs: 600_000 };

/** The ruler step whose labels stay at least `minGapPx` apart at a scale. */
export function rulerStep(scale: number, minGapPx = 72): RulerStep {
  return RULER_STEPS.find((step) => (step.majorMs / 1000) * scale >= minGapPx) ?? LAST_STEP;
}

/** A tick of the ruler; the major ones carry a label. */
export interface RulerTick {
  readonly timeMs: number;
  readonly major: boolean;
}

/** The ticks from one time to another, both included. */
export function rulerTicks(fromMs: number, toMs: number, step: RulerStep): RulerTick[] {
  const ticks: RulerTick[] = [];
  for (let time = Math.max(0, Math.ceil(fromMs / step.minorMs)) * step.minorMs; time <= toMs; time += step.minorMs) {
    ticks.push({ timeMs: time, major: time % step.majorMs === 0 });
  }
  return ticks;
}

const pad = (value: number) => String(value).padStart(2, "0");

/** A ruler label: `m:ss`, `h:mm:ss` past an hour, with tenths or hundredths when labels are less than a second apart. */
export function rulerLabel(timeMs: number, majorMs: number): string {
  const total = Math.max(0, Math.round(timeMs));
  const hours = Math.floor(total / 3_600_000);
  const minutes = Math.floor(total / 60_000) % 60;
  const head = hours > 0 ? `${hours}:${pad(minutes)}` : `${minutes}`;
  const digits = majorMs < 100 ? 2 : majorMs < 1000 ? 1 : 0;
  const fraction =
    digits > 0
      ? `.${String(total % 1000)
          .padStart(3, "0")
          .slice(0, digits)}`
      : "";
  return `${head}:${pad(Math.floor(total / 1000) % 60)}${fraction}`;
}

/** The pixels to scroll in a frame while a drag nears an edge of the view: more the closer it gets, 0 away from the edges. */
export function edgeScroll(pointerPx: number, startPx: number, endPx: number, zonePx = 48, maxPx = 20): number {
  if (pointerPx < startPx + zonePx) return -Math.ceil(maxPx * Math.min(1, (startPx + zonePx - pointerPx) / zonePx));
  if (pointerPx > endPx - zonePx) return Math.ceil(maxPx * Math.min(1, (pointerPx - endPx + zonePx) / zonePx));
  return 0;
}

/** Edits someone proposes, such as an agent: clips to add, clips to change and clips to remove. Shown apart until accepted. */
export interface TimelineProposal {
  readonly id: string;
  readonly label: string;
  /** Clips to add, or to change when their id is already in the project. */
  readonly clips?: ReadonlyArray<TimelineClip>;
  readonly removed?: ReadonlyArray<string>;
}

/** A proposed clip as the timeline shows it, over the clips that are there. */
export interface TimelineGhost {
  readonly clip: TimelineClip;
  readonly change: "added" | "changed" | "removed";
}

/** The ghosts of a proposal; ids it names that are not in the project are left out of the removals. */
export function ghostsOf(project: TimelineProject, proposal: TimelineProposal): TimelineGhost[] {
  const present = new Map(project.clips.map((clip) => [clip.id, clip]));
  const ghosts: TimelineGhost[] = (proposal.clips ?? []).map((clip) => ({
    clip,
    change: present.has(clip.id) ? "changed" : "added",
  }));
  for (const id of proposal.removed ?? []) {
    const clip = present.get(id);
    if (clip !== undefined) ghosts.push({ clip, change: "removed" });
  }
  return ghosts;
}

/** The project with a proposal accepted, under the same rules as every edit. */
export function applyProposal(project: TimelineProject, proposal: TimelineProposal): TimelineEdit {
  const removed = new Set(proposal.removed ?? []);
  const incoming = new Map((proposal.clips ?? []).map((clip) => [clip.id, clip]));
  if (removed.size === 0 && incoming.size === 0) return refuse("missing");
  const rows = trackRows(project);
  for (const clip of project.clips) {
    if ((removed.has(clip.id) || incoming.has(clip.id)) && isLocked(project, clip.trackId))
      return refuse("locked", clip.id);
  }
  for (const clip of incoming.values()) {
    if (!rows.has(clip.trackId)) return refuse("missing", clip.id);
    if (isLocked(project, clip.trackId)) return refuse("locked", clip.id);
  }
  const kept = project.clips.filter((clip) => !removed.has(clip.id)).map((clip) => incoming.get(clip.id) ?? clip);
  const present = new Set(project.clips.map((clip) => clip.id));
  const clips = [...kept, ...[...incoming.values()].filter((clip) => !present.has(clip.id))];
  const hit = overlapIn(clips, new Set(incoming.keys()));
  if (hit !== null) return refuse("overlap", hit);
  return { ok: true, project: { ...project, clips }, selection: [...incoming.keys()] };
}

/** The project, the selected clips and what undo and redo would take back or make again, null when there is nothing. */
export interface TimelineState {
  readonly project: TimelineProject;
  readonly selection: ReadonlyArray<string>;
  readonly undoLabel: string | null;
  readonly redoLabel: string | null;
}

/** A project with its selection and its history, which components listen to. */
export interface TimelineStore {
  getState(): TimelineState;
  /** Starts listening; the returned function stops. */
  subscribe(listener: () => void): () => void;
  /** Keeps an accepted edit in the history under a label, and gives the edit back so that a refusal can be told. */
  apply(edit: TimelineEdit, label: string): TimelineEdit;
  select(ids: ReadonlyArray<string>): void;
  /** Takes back the last edit, and gives its label; null when there was none. */
  undo(): string | null;
  /** Makes the last edit taken back again, and gives its label; null when there was none. */
  redo(): string | null;
  /** Starts over from a project, with an empty history. */
  load(project: TimelineProject): void;
}

interface Entry {
  readonly project: TimelineProject;
  readonly label: string;
}

/** A store over a project; the history keeps the last `limit` edits. */
export function createTimelineStore(initial: TimelineProject, limit = 200): TimelineStore {
  let past: Entry[] = [];
  let future: Entry[] = [];
  let state: TimelineState = { project: initial, selection: [], undoLabel: null, redoLabel: null };
  const listeners = new Set<() => void>();
  const notify = () => {
    for (const listener of [...listeners]) listener();
  };
  const show = (project: TimelineProject, selection: ReadonlyArray<string>) => {
    const present = new Set(project.clips.map((clip) => clip.id));
    state = {
      project,
      selection: selection.filter((id) => present.has(id)),
      undoLabel: past[past.length - 1]?.label ?? null,
      redoLabel: future[future.length - 1]?.label ?? null,
    };
    notify();
  };
  return {
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    apply(edit, label) {
      if (!edit.ok || edit.project === state.project) return edit;
      past.push({ project: state.project, label });
      if (past.length > limit) past = past.slice(past.length - limit);
      future = [];
      show(edit.project, edit.selection ?? state.selection);
      return edit;
    },
    select(ids) {
      if (ids.length === state.selection.length && ids.every((id, index) => state.selection[index] === id)) return;
      show(state.project, ids);
    },
    undo() {
      const entry = past.pop();
      if (entry === undefined) return null;
      future.push({ project: state.project, label: entry.label });
      show(entry.project, state.selection);
      return entry.label;
    },
    redo() {
      const entry = future.pop();
      if (entry === undefined) return null;
      past.push({ project: state.project, label: entry.label });
      show(entry.project, state.selection);
      return entry.label;
    },
    load(project) {
      past = [];
      future = [];
      show(project, []);
    },
  };
}
