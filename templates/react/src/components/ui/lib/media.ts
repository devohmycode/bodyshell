// What every media component shares, whatever plays the media: an HTML media
// element, a HyperFrames composition, a web view or a native audio engine.
// Times are milliseconds from the start of the media. The clock is what the
// transport bar, the timeline, the waveform and the synced text listen to; the
// time model ties each spoken word to its place in the text and in the audio.
// docs/media.md, in the Bodyshell repository, describes them for every stack.

/** A stretch of time in milliseconds, from `startMs` included to `endMs` excluded. */
export interface TimeRange {
  readonly startMs: number;
  readonly endMs: number;
}

/** Whether the media can play: nothing loaded yet, loading, ready, or failed. */
export type MediaStatus = "empty" | "loading" | "ready" | "error";

/** Where a player stands, as its clock reports it. */
export interface MediaClockState {
  readonly status: MediaStatus;
  /** The position, from the start of the media. */
  readonly timeMs: number;
  /** The length of the media; null while unknown, when time controls stay disabled. */
  readonly durationMs: number | null;
  readonly playing: boolean;
  /** True while playback waits for data. */
  readonly buffering: boolean;
  /** The playback speed: 1 is normal. */
  readonly rate: number;
  /** The frames per second of a video or a composition; null for sound. */
  readonly fps: number | null;
  /** The A-B loop, when one is set: at its end, playback goes back to its start. */
  readonly loop: TimeRange | null;
}

/**
 * What every player gives the components that follow it. Listeners hear every
 * change, and every animation frame while the media plays: the `timeupdate`
 * event of a media element comes too rarely to highlight words.
 */
export interface MediaClock {
  getState(): MediaClockState;
  play(): Promise<void>;
  pause(): void;
  /** Moves to a position, which the clock keeps within the media. */
  seek(timeMs: number): void;
  setRate(rate: number): void;
  setLoop(range: TimeRange | null): void;
  /** Starts listening; the returned function stops. */
  subscribe(listener: (state: MediaClockState) => void): () => void;
}

// A frame starts every 1000 / fps ms, which is rarely a whole number: this
// margin keeps a time computed from a frame on that frame.
const FRAME_EPSILON = 1e-6;

/** The frame shown at a time; frames count from 0. */
export function frameAt(timeMs: number, fps: number): number {
  return Math.floor((timeMs * fps) / 1000 + FRAME_EPSILON);
}

/** The time a frame starts. */
export function frameStart(frame: number, fps: number): number {
  return (frame * 1000) / fps;
}

/**
 * Where a step moves the position: to a frame start when the media has
 * frames (forward, the next one; back, the start of the frame shown, or the
 * one before when already on it), else by a tenth of a second. The clock
 * keeps the result within the media.
 */
export function stepTime(timeMs: number, fps: number | null, direction: 1 | -1): number {
  if (fps === null) return Math.max(0, timeMs + direction * 100);
  const frame = frameAt(timeMs, fps);
  if (direction === 1) return frameStart(frame + 1, fps);
  const start = frameStart(frame, fps);
  return timeMs - start < 0.5 ? frameStart(Math.max(0, frame - 1), fps) : start;
}

/** The playback speeds a transport bar offers. */
export const PLAYBACK_RATES = [0.5, 0.75, 1, 1.25, 1.5, 2] as const;

/** The next speed of `PLAYBACK_RATES` above or below a speed, or the same at either end. */
export function nextRate(rate: number, direction: 1 | -1): number {
  const rates: readonly number[] = PLAYBACK_RATES;
  const next = direction === 1 ? rates.find((step) => step > rate) : [...rates].reverse().find((step) => step < rate);
  return next ?? rate;
}

const pad = (value: number, digits = 2) => String(value).padStart(digits, "0");

/**
 * A time as `hh:mm:ss:ff` when the media has frames, else `hh:mm:ss.mmm`.
 * Frame timecodes drop no frames: at 29.97 fps, each second counts 30.
 */
export function formatTimecode(timeMs: number, fps: number | null): string {
  const time = Math.max(0, timeMs);
  if (fps === null) {
    const ms = Math.floor(time);
    const seconds = Math.floor(ms / 1000);
    return `${pad(Math.floor(seconds / 3600))}:${pad(Math.floor(seconds / 60) % 60)}:${pad(seconds % 60)}.${pad(ms % 1000, 3)}`;
  }
  const perSecond = Math.round(fps);
  const frame = frameAt(time, fps);
  const seconds = Math.floor(frame / perSecond);
  return `${pad(Math.floor(seconds / 3600))}:${pad(Math.floor(seconds / 60) % 60)}:${pad(seconds % 60)}:${pad(frame % perSecond)}`;
}

/**
 * The time a timecode names, or null when it cannot be read. `hh:mm:ss:ff`
 * counts frames and needs a frame rate; `ss`, `mm:ss` and `hh:mm:ss`, each
 * with an optional `.mmm`, are clock time.
 */
export function parseTimecode(text: string, fps: number | null): number | null {
  const parts = text.trim().split(":");
  if (parts.length === 4) {
    if (fps === null || !parts.every((part) => /^\d+$/.test(part))) return null;
    const [hours = 0, minutes = 0, seconds = 0, frames = 0] = parts.map(Number);
    const perSecond = Math.round(fps);
    if (minutes >= 60 || seconds >= 60 || frames >= perSecond) return null;
    return frameStart(((hours * 60 + minutes) * 60 + seconds) * perSecond + frames, fps);
  }
  if (parts.length > 3) return null;
  const last = parts[parts.length - 1] ?? "";
  if (!/^\d+(?:\.\d+)?$/.test(last) || !parts.slice(0, -1).every((part) => /^\d+$/.test(part))) return null;
  const [seconds = 0, minutes = 0, hours = 0] = parts.map(Number).reverse();
  if ((parts.length > 1 && seconds >= 60) || (parts.length > 2 && minutes >= 60)) return null;
  // Rounded to the microsecond: 1.234 s is not exactly 1234 ms in binary.
  return Math.round(((hours * 60 + minutes) * 60 + seconds) * 1_000_000) / 1000;
}

/** A spoken word: where it is in its segment's text, and when it is heard. */
export interface Word {
  /** The word as written, its punctuation included. */
  readonly text: string;
  /** Where it starts in the segment's text, in UTF-16 code units. */
  readonly charStart: number;
  /** Where it ends in the segment's text (excluded), in UTF-16 code units. */
  readonly charEnd: number;
  /** When it starts, from the start of the segment's audio. */
  readonly startMs: number;
  /** When it ends, from the start of the segment's audio. */
  readonly endMs: number;
  /** An audio tag such as `[whispers]`: written for the model, not spoken. */
  readonly tag?: boolean;
  /** How unsure a forced alignment is of this word (higher is worse); absent when the speech model gave the times. */
  readonly loss?: number;
}

/** A segment's audio: stale (its text, voice or settings changed), being made, ready, or failed. */
export type SegmentStatus = "stale" | "generating" | "ready" | "failed";

/** What makes a segment's audio: when one of these changes, the audio is stale. */
export interface SpeechInput {
  readonly text: string;
  readonly voiceId: string;
  readonly modelId: string;
  /** Delivery instructions ("warm, unhurried"), for the models that take them. */
  readonly instructions?: string;
  /** The model settings that change the audio: speed, stability, pitch… */
  readonly settings?: Readonly<Record<string, string | number | boolean>>;
}

/** A piece of a script, spoken by one voice in one take. */
export interface Segment extends SpeechInput {
  readonly id: string;
  /** The speaker, in a dialogue. */
  readonly speakerId?: string;
  readonly status: SegmentStatus;
  /** The fingerprint of the input the current audio was made from. */
  readonly fingerprint?: string;
  /** Where the audio is: a URL, a file path or an asset id. */
  readonly audioRef?: string;
  readonly durationMs?: number;
  /** The words of the current audio; empty while the segment is stale. */
  readonly words: readonly Word[];
  /** The silence after the segment, before the next one. */
  readonly gapAfterMs?: number;
}

/** The character timings a speech model returns with its audio, as ElevenLabs does (`alignment`). */
export interface CharacterAlignment {
  readonly characters: readonly string[];
  readonly character_start_times_seconds: readonly number[];
  readonly character_end_times_seconds: readonly number[];
}

/**
 * The words of a text from its character timings. White space ends a word; an
 * audio tag in brackets stays one word, spaces included, and is marked `tag`
 * (a line break ends a tag left open). Take the alignment of the original
 * text, not the normalized one, so that the offsets match the text shown.
 */
export function wordsFromCharacters(alignment: CharacterAlignment): Word[] {
  const { characters, character_start_times_seconds: starts, character_end_times_seconds: ends } = alignment;
  if (starts.length !== characters.length || ends.length !== characters.length) {
    throw new RangeError("The alignment's three lists must have the same length.");
  }
  const words: Word[] = [];
  let word: { text: string; charStart: number; startMs: number; endMs: number; tag: boolean } | null = null;
  const close = () => {
    if (word === null) return;
    const { text, charStart, startMs, endMs, tag } = word;
    const charEnd = charStart + text.length;
    words.push(tag ? { text, charStart, charEnd, startMs, endMs, tag } : { text, charStart, charEnd, startMs, endMs });
    word = null;
  };
  let offset = 0;
  characters.forEach((character, index) => {
    const startMs = Math.round((starts[index] ?? 0) * 1000);
    const endMs = Math.round((ends[index] ?? 0) * 1000);
    const inTag = word?.tag === true;
    if (inTag ? /[\r\n]/.test(character) : /^\s+$/.test(character)) {
      close();
    } else {
      if (character === "[" && !inTag) close();
      if (word === null) word = { text: "", charStart: offset, startMs, endMs, tag: character === "[" };
      word.text += character;
      word.endMs = Math.max(word.endMs, endMs);
      if (word.tag && character === "]") close();
    }
    offset += character.length;
  });
  close();
  return words;
}

/**
 * The index of the word heard at a time: the last word started at or before
 * it, so that the highlight holds through the silence between two words.
 * Audio tags are skipped; -1 comes before the first word. The words must be
 * in time order, as `wordsFromCharacters` gives them.
 */
export function wordIndexAt(words: readonly Word[], timeMs: number): number {
  let low = 0;
  let high = words.length - 1;
  let found = -1;
  while (low <= high) {
    const middle = (low + high) >> 1;
    if ((words[middle]?.startMs ?? Infinity) <= timeMs) {
      found = middle;
      low = middle + 1;
    } else {
      high = middle - 1;
    }
  }
  while (found >= 0 && words[found]?.tag === true) found--;
  return found;
}

/** Where each segment starts on its script's timeline: the lengths and gaps of the segments before it. */
export function segmentStarts(segments: readonly Segment[]): number[] {
  const starts: number[] = [];
  let time = 0;
  for (const segment of segments) {
    starts.push(time);
    time += (segment.durationMs ?? 0) + (segment.gapAfterMs ?? 0);
  }
  return starts;
}

/** Where a time falls on a script's timeline. */
export interface ScriptPosition {
  /** The index of the segment heard. */
  readonly segment: number;
  /** The index of the word heard in it; -1 before its first word, or while it is not ready. */
  readonly word: number;
  /** The time from the start of the segment. */
  readonly offsetMs: number;
}

/**
 * The segment and the word heard at a time on a script's timeline, or null
 * before it starts. A segment that is not ready has no word timings: it plays
 * as a block.
 */
export function locate(segments: readonly Segment[], timeMs: number): ScriptPosition | null {
  if (timeMs < 0) return null;
  const starts = segmentStarts(segments);
  let index = 0;
  while (index + 1 < starts.length && (starts[index + 1] ?? Infinity) <= timeMs) index++;
  const segment = segments[index];
  if (segment === undefined) return null;
  const offsetMs = timeMs - (starts[index] ?? 0);
  return { segment: index, word: segment.status === "ready" ? wordIndexAt(segment.words, offsetMs) : -1, offsetMs };
}

/** FNV-1a on 32 bits over the UTF-8 bytes of a text, as 8 hexadecimal digits. */
export function fnv1a32(text: string): string {
  let hash = 0x811c9dc5;
  for (const byte of new TextEncoder().encode(text)) {
    hash = Math.imul(hash ^ byte, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, "0");
}

/**
 * The text a speech fingerprint is computed from: a version, the model, the
 * voice, the instructions, the settings (sorted by key, `key=value`, joined by
 * U+001E) and the text, joined by U+001F. Every stack builds the same text.
 */
export function canonicalSpeechInput(input: SpeechInput): string {
  const settings = Object.entries(input.settings ?? {})
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([key, value]) => `${key}=${String(value)}`)
    .join("\u001e");
  return ["v1", input.modelId, input.voiceId, input.instructions ?? "", settings, input.text].join("\u001f");
}

/** The fingerprint of what makes a segment's audio: the same value in every stack for the same input. */
export function speechFingerprint(input: SpeechInput): string {
  return fnv1a32(canonicalSpeechInput(input));
}

/** True when a segment's audio no longer matches its text, voice, instructions or settings. */
export function isStale(segment: Segment): boolean {
  return segment.fingerprint !== speechFingerprint(segment);
}
