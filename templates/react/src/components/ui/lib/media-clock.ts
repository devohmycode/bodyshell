// A media clock (lib/media.ts) over an HTML <audio> or <video> element. Its
// state follows the element's events, and the position is read on every
// animation frame while it plays, since `timeupdate` comes about four times a
// second. The A-B loop is kept here: past the loop's end, playback goes back
// to its start. Nothing here depends on React.
import type { MediaClock, MediaClockState, MediaStatus, TimeRange } from "./media.ts";

export interface ElementClockOptions {
  /** The frame rate of a video, which the element does not tell; null, the default, for sound. */
  readonly fps?: number | null;
}

/** A clock over an element, and the way to let it go. */
export interface ElementClock extends MediaClock {
  /** Stops following the element. */
  dispose(): void;
}

/** The state of no media, for a component that has no clock yet. */
export const EMPTY_CLOCK_STATE: MediaClockState = {
  status: "empty",
  timeMs: 0,
  durationMs: null,
  playing: false,
  buffering: false,
  rate: 1,
  fps: null,
  loop: null,
};

// Ready states by number: HTMLMediaElement's constants are not everywhere
// (tests, server rendering).
const HAVE_METADATA = 1;
const HAVE_FUTURE_DATA = 3;

const EVENTS = [
  "loadstart",
  "loadedmetadata",
  "durationchange",
  "canplay",
  "play",
  "playing",
  "pause",
  "waiting",
  "seeking",
  "seeked",
  "ratechange",
  "timeupdate",
  "ended",
  "emptied",
  "error",
] as const;

function statusOf(element: HTMLMediaElement): MediaStatus {
  if (element.error !== null) return "error";
  if (element.readyState >= HAVE_METADATA) return "ready";
  return (element.currentSrc || element.src) === "" ? "empty" : "loading";
}

/** Follows an <audio> or <video> element until `dispose`. */
export function elementClock(element: HTMLMediaElement, options: ElementClockOptions = {}): ElementClock {
  const fps = options.fps ?? null;
  const listeners = new Set<(state: MediaClockState) => void>();
  let loop: TimeRange | null = null;
  let frame: number | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const read = (): MediaClockState => {
    const playing = !element.paused && !element.ended;
    return {
      status: statusOf(element),
      timeMs: element.currentTime * 1000,
      durationMs: Number.isFinite(element.duration) ? element.duration * 1000 : null,
      playing,
      buffering: playing && element.readyState < HAVE_FUTURE_DATA,
      rate: element.playbackRate,
      fps,
      loop,
    };
  };
  let state = read();

  /** Reads the element again, and tells the listeners when something changed. */
  const update = () => {
    const next = read();
    const same =
      next.status === state.status &&
      next.timeMs === state.timeMs &&
      next.durationMs === state.durationMs &&
      next.playing === state.playing &&
      next.buffering === state.buffering &&
      next.rate === state.rate &&
      next.loop === state.loop;
    if (same) return;
    state = next;
    for (const listener of listeners) listener(state);
  };

  /** Brings playback back to the loop's start once past its end. */
  const keepInLoop = () => {
    if (loop !== null && element.currentTime * 1000 >= loop.endMs) element.currentTime = loop.startMs / 1000;
  };

  const stopFollowing = () => {
    if (frame !== undefined) cancelAnimationFrame(frame);
    if (timer !== undefined) clearTimeout(timer);
    frame = undefined;
    timer = undefined;
  };

  const tick = () => {
    frame = undefined;
    timer = undefined;
    keepInLoop();
    update();
    if (state.playing) follow();
  };

  /** Reads the position again on the next frame, while playing. */
  function follow() {
    if (frame !== undefined || timer !== undefined) return;
    if (typeof requestAnimationFrame === "function") frame = requestAnimationFrame(tick);
    else timer = setTimeout(tick, 16);
  }

  const onEvent = (event: Event) => {
    if (event.type === "timeupdate") keepInLoop();
    update();
    if (state.playing) follow();
    else stopFollowing();
  };
  for (const type of EVENTS) element.addEventListener(type, onEvent);

  return {
    getState: () => state,
    play: () => element.play(),
    pause: () => element.pause(),
    seek(timeMs) {
      element.currentTime = Math.min(Math.max(0, timeMs), state.durationMs ?? Number.POSITIVE_INFINITY) / 1000;
      update();
    },
    setRate(rate) {
      element.playbackRate = rate;
      update();
    },
    setLoop(range) {
      loop =
        range === null
          ? null
          : { startMs: Math.min(range.startMs, range.endMs), endMs: Math.max(range.startMs, range.endMs) };
      update();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    dispose() {
      stopFollowing();
      for (const type of EVENTS) element.removeEventListener(type, onEvent);
      listeners.clear();
    },
  };
}
