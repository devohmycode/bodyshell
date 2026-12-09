// What a drop zone and its list of uploads share: the rules that refuse a
// file (its type, its size, one too many), and the queue that sends the
// others, a few at a time, with a function the application gives; that
// function reports how far each file is and stops when asked. Pure: no DOM,
// no React.

/** What the rules need to know of a file; a `File` of the browser is one. */
export interface FileFacts {
  readonly name: string;
  /** In bytes. */
  readonly size: number;
  /** The media type, such as "image/png"; empty when unknown. */
  readonly type: string;
}

export interface UploadRules {
  /** What is taken, as the `accept` of a file input writes it: ".pdf", "image/*", "text/plain". Left out: any file. */
  readonly accept?: ReadonlyArray<string>;
  /** The most a file can weigh, in bytes. */
  readonly maxSize?: number;
  /** The most files the list holds, those waiting, being sent and sent. */
  readonly maxFiles?: number;
}

/** Why a file is refused: its type, its size, or one too many. */
export type UploadRefusal = "type" | "size" | "count";

/** Where a file stands: waiting, being sent, sent, failed, stopped by the user, or refused by the rules. */
export type UploadState = "queued" | "sending" | "done" | "failed" | "canceled" | "refused";

export interface UploadItem {
  readonly id: string;
  readonly name: string;
  readonly size: number;
  readonly type: string;
  readonly state: UploadState;
  /** How far the sending is, from 0 to 1. */
  readonly progress: number;
  /** Why a refused file was refused. */
  readonly refusal?: UploadRefusal;
  /** The limit a refused file went over: bytes for its size, files for one too many. */
  readonly limit?: number;
  /** Why a sending failed, in the application's words. */
  readonly error?: string;
}

/**
 * Sends one file: what the application gives. It tells how far it is, from
 * 0 to 1, stops when the signal aborts, and fails by rejecting with an
 * `Error` whose message says why.
 */
export type SendFile<F> = (
  file: F,
  report: { readonly onProgress: (progress: number) => void; readonly signal: AbortSignal },
) => Promise<void>;

export interface Uploads<F> {
  /** The files, in the order they came; the same array until something changes. */
  readonly getItems: () => ReadonlyArray<UploadItem>;
  /** Follows the list; gives the function that stops it. */
  readonly subscribe: (listener: () => void) => () => void;
  /** Takes files in: those the rules refuse stay in the list, with the reason. */
  readonly add: (files: ReadonlyArray<F>) => void;
  /** Stops a file that waits or is being sent. */
  readonly cancel: (id: string) => void;
  /** Sends again a file that failed or was stopped. */
  readonly retry: (id: string) => void;
  /** Takes a file off the list, stopping its sending. */
  readonly remove: (id: string) => void;
  /** Takes off the list every file that neither waits nor is being sent. */
  readonly clear: () => void;
}

/** True when the file is one of those an `accept` list takes; an empty list takes every file. */
export function accepts(file: FileFacts, accept: ReadonlyArray<string>): boolean {
  if (accept.length === 0) return true;
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return accept.some((entry) => {
    const pattern = entry.trim().toLowerCase();
    if (pattern.startsWith(".")) return name.endsWith(pattern);
    if (pattern.endsWith("/*")) return type.startsWith(pattern.slice(0, -1));
    return type === pattern;
  });
}

/** Why the rules refuse a file, or null when they take it; `held` counts the files the list already holds. */
export function refusalOf(file: FileFacts, rules: UploadRules, held: number): UploadRefusal | null {
  if (rules.accept !== undefined && !accepts(file, rules.accept)) return "type";
  if (rules.maxSize !== undefined && file.size > rules.maxSize) return "size";
  if (rules.maxFiles !== undefined && held >= rules.maxFiles) return "count";
  return null;
}

const UNITS = ["byte", "kilobyte", "megabyte", "gigabyte"] as const;

/** A size as a language writes it, 1,024 bytes to the kilobyte: "512 bytes", "1.5 kB", "2 MB"; "1,5 ko" in French. */
export function formatBytes(bytes: number, locale?: Intl.LocalesArgument): string {
  let value = Math.max(0, bytes);
  let unit = 0;
  while (value >= 1024 && unit < UNITS.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return new Intl.NumberFormat(locale, {
    style: "unit",
    unit: UNITS[unit] ?? "byte",
    unitDisplay: unit === 0 ? "long" : "short",
    maximumFractionDigits: unit > 0 && value < 10 ? 1 : 0,
  }).format(value);
}

/**
 * A queue of uploads: it sends `concurrent` files at a time (3 when left
 * out) with `send`, and keeps the refused ones in the list. An answer that
 * comes after its file was stopped, sent again or removed changes nothing.
 */
export function createUploads<F extends FileFacts>(
  send: SendFile<F>,
  { rules = {}, concurrent = 3 }: { readonly rules?: UploadRules; readonly concurrent?: number } = {},
): Uploads<F> {
  interface Entry {
    readonly file: F;
    item: UploadItem;
    /** What stops the sending under way. */
    stop: AbortController | null;
    /** Counts the sendings of this file: an answer from an earlier one is ignored. */
    run: number;
  }
  let entries: Entry[] = [];
  let items: ReadonlyArray<UploadItem> = [];
  let count = 0;
  const listeners = new Set<() => void>();

  const publish = () => {
    items = entries.map((entry) => entry.item);
    for (const listener of [...listeners]) listener();
  };
  const find = (id: string) => entries.find((entry) => entry.item.id === id);
  const held = () => entries.filter((entry) => /^(queued|sending|done)$/.test(entry.item.state)).length;
  /** The item as it first came in, in another state: without what a sending left on it. */
  const fresh = ({ id, name, size, type }: UploadItem, state: UploadState): UploadItem => ({
    id,
    name,
    size,
    type,
    state,
    progress: 0,
  });

  const start = (entry: Entry) => {
    entry.run += 1;
    const run = entry.run;
    const stop = new AbortController();
    entry.stop = stop;
    entry.item = fresh(entry.item, "sending");
    const live = () => entry.run === run && entry.item.state === "sending" && entries.includes(entry);
    const settle = (item: UploadItem) => {
      entry.stop = null;
      entry.item = item;
      pump();
      publish();
    };
    let sending: Promise<void>;
    try {
      sending = send(entry.file, {
        signal: stop.signal,
        onProgress: (progress) => {
          const share = Math.min(1, Math.max(0, progress));
          if (!live() || Number.isNaN(share) || share === entry.item.progress) return;
          entry.item = { ...entry.item, progress: share };
          publish();
        },
      });
    } catch (error) {
      sending = Promise.reject(error);
    }
    sending.then(
      () => {
        if (live()) settle({ ...entry.item, state: "done", progress: 1 });
      },
      (error: unknown) => {
        if (!live()) return;
        const message = error instanceof Error ? error.message : typeof error === "string" ? error : "";
        settle({ ...entry.item, state: "failed", ...(message === "" ? {} : { error: message }) });
      },
    );
  };

  /** Starts the files that wait while fewer than `concurrent` are being sent. */
  const pump = () => {
    let running = entries.filter((entry) => entry.item.state === "sending").length;
    for (const entry of entries) {
      if (running >= Math.max(1, concurrent)) break;
      if (entry.item.state !== "queued") continue;
      start(entry);
      running += 1;
    }
  };

  const halt = (entry: Entry) => {
    entry.stop?.abort();
    entry.stop = null;
  };

  return {
    getItems: () => items,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    add: (files) => {
      if (files.length === 0) return;
      for (const file of files) {
        const refusal = refusalOf(file, rules, held());
        const limit = refusal === "size" ? rules.maxSize : refusal === "count" ? rules.maxFiles : undefined;
        count += 1;
        const item: UploadItem = {
          id: `upload-${count}`,
          name: file.name,
          size: file.size,
          type: file.type,
          state: "queued",
          progress: 0,
        };
        const refused: UploadItem | null =
          refusal === null ? null : { ...item, state: "refused", refusal, ...(limit === undefined ? {} : { limit }) };
        entries.push({ file, stop: null, run: 0, item: refused ?? item });
      }
      pump();
      publish();
    },
    cancel: (id) => {
      const entry = find(id);
      if (entry === undefined || !/^(queued|sending)$/.test(entry.item.state)) return;
      halt(entry);
      entry.item = { ...entry.item, state: "canceled" };
      pump();
      publish();
    },
    retry: (id) => {
      const entry = find(id);
      if (entry === undefined || !/^(failed|canceled)$/.test(entry.item.state)) return;
      entry.item = fresh(entry.item, "queued");
      pump();
      publish();
    },
    remove: (id) => {
      const entry = find(id);
      if (entry === undefined) return;
      halt(entry);
      entries = entries.filter((other) => other !== entry);
      pump();
      publish();
    },
    clear: () => {
      const kept = entries.filter((entry) => /^(queued|sending)$/.test(entry.item.state));
      if (kept.length === entries.length) return;
      entries = kept;
      publish();
    },
  };
}
