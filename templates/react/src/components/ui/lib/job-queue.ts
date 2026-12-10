// The generation jobs an app follows. Each job goes through its provider's
// adapter (jobs.ts) and is asked where it stands until it ends. The queue keeps
// its jobs in a storage, so that after a reload it finds them again and asks
// each provider where they are. Drafts, cancel, retry and removal are here too,
// with the elapsed time and the progress a component shows. Pure: no DOM, no
// framework; the clock, the timers and the storage are given.
import {
  advanceJob,
  errorSnapshot,
  type GenerationRequest,
  isTerminal,
  type Job,
  type JobCost,
  JOB_STATES,
  type JobSnapshot,
  type ProviderAdapter,
} from "./jobs.ts";

/** Where the queue keeps its jobs: `localStorage`, or anything with the same two methods. */
export interface JobStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface JobQueueOptions {
  /** One adapter per provider; a job names its adapter by id. */
  readonly adapters: ReadonlyArray<ProviderAdapter>;
  readonly storage?: JobStorage;
  /** The storage key; required with a storage. */
  readonly key?: string;
  /** Epoch milliseconds. */
  readonly now?: () => number;
  /** How often a provider is asked where a job stands. */
  readonly pollMs?: number;
  /** Runs a function later; the returned function stops it. */
  readonly schedule?: (run: () => void, ms: number) => () => void;
  /** Makes the id of a new job. */
  readonly newId?: () => string;
  /** How many ended jobs are kept, the newest first; jobs in progress are always kept. */
  readonly keep?: number;
}

/** What a new job can carry besides its request. */
export interface JobExtras {
  /** The result this job starts from: an extension, a remix, an upscale. */
  readonly parentId?: string;
  readonly expectedMs?: number;
  readonly cost?: JobCost;
}

/** The jobs of an app, which components listen to. */
export interface JobQueue {
  /** Every job, the newest first. */
  getJobs(): ReadonlyArray<Job>;
  /** Starts listening; the returned function stops. */
  subscribe(listener: () => void): () => void;
  /** Keeps a request as a draft, which `send` submits; its id comes back. */
  create(request: GenerationRequest, provider: string, extras?: JobExtras): string;
  /** Submits a draft. */
  send(id: string): void;
  /** Submits a request at once; the new job's id comes back. */
  submit(request: GenerationRequest, provider: string, extras?: JobExtras): string;
  /** Stops a job that has not ended, at its provider too. */
  cancel(id: string): Promise<void>;
  /** Sends a failed or canceled job again, as a new job that names it; the new id, or null. */
  retry(id: string): string | null;
  /** Takes away a job that has ended, or a draft. */
  remove(id: string): void;
  /** Asks the provider of every job that has a request id and has not ended where it stands, and follows it. */
  resume(): void;
  /** Stops asking, until `resume`; the jobs stay in the storage. */
  dispose(): void;
}

/** The error a job keeps when a reload came before its provider answered: nothing tells whether it was sent. */
export const INTERRUPTED = "interrupted";

const isJob = (value: unknown): value is Job => {
  if (value === null || typeof value !== "object") return false;
  const job = value as Partial<Job>;
  return (
    typeof job.id === "string" &&
    typeof job.provider === "string" &&
    typeof job.createdAt === "number" &&
    typeof job.snapshot === "object" &&
    job.snapshot !== null &&
    JOB_STATES.some((state) => state === job.snapshot?.state)
  );
};

/** The jobs a storage holds; nothing when it holds none, or something else. */
export function readJobs(storage: JobStorage | undefined, key: string | undefined): Job[] {
  if (storage === undefined || key === undefined) return [];
  try {
    const value: unknown = JSON.parse(storage.getItem(key) ?? "[]");
    return Array.isArray(value) ? value.filter(isJob) : [];
  } catch {
    return [];
  }
}

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));
const codeOf = (error: unknown) => {
  const code = (error as { code?: unknown } | null)?.code;
  return typeof code === "string" ? code : undefined;
};

let counter = 0;
const defaultId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `job-${Date.now()}-${(counter += 1)}`;

export function createJobQueue(options: JobQueueOptions): JobQueue {
  const { storage, key } = options;
  const now = options.now ?? (() => Date.now());
  const pollMs = options.pollMs ?? 1500;
  const schedule =
    options.schedule ??
    ((run: () => void, ms: number) => {
      const timer = setTimeout(run, ms);
      return () => clearTimeout(timer);
    });
  const newId = options.newId ?? defaultId;
  const keep = options.keep ?? 50;
  const adapters = new Map(options.adapters.map((adapter) => [adapter.id, adapter]));
  const listeners = new Set<() => void>();
  const timers = new Map<string, () => void>();
  let jobs: ReadonlyArray<Job> = readJobs(storage, key);
  let disposed = false;

  const find = (id: string) => jobs.find((job) => job.id === id);

  const commit = (next: ReadonlyArray<Job>) => {
    if (next === jobs) return;
    let ended = 0;
    jobs = next.filter((job) => !isTerminal(job.snapshot.state) || (ended += 1) <= keep);
    if (storage !== undefined && key !== undefined) {
      try {
        storage.setItem(key, JSON.stringify(jobs));
      } catch {
        // A full or refused storage keeps the jobs for this session only.
      }
    }
    for (const listener of [...listeners]) listener();
  };

  const change = (id: string, update: (job: Job) => Job) => {
    const job = find(id);
    if (job === undefined) return;
    const next = update(job);
    if (next !== job) commit(jobs.map((other) => (other.id === id ? next : other)));
  };

  const hear = (id: string, snapshot: JobSnapshot) => change(id, (job) => advanceJob(job, snapshot, now()));

  const stop = (id: string) => {
    timers.get(id)?.();
    timers.delete(id);
  };

  /** Asks the provider where a job stands after a while, again and again until it ends. */
  const follow = (id: string, delay: number) => {
    stop(id);
    const job = find(id);
    const adapter = job === undefined ? undefined : adapters.get(job.provider);
    if (
      disposed ||
      job === undefined ||
      adapter === undefined ||
      job.requestId === undefined ||
      isTerminal(job.snapshot.state)
    )
      return;
    const requestId = job.requestId;
    timers.set(
      id,
      schedule(() => {
        timers.delete(id);
        adapter.status(requestId).then(
          (snapshot) => {
            hear(id, snapshot);
            follow(id, pollMs);
          },
          // A provider out of reach is asked again, less often: the job stays where it was.
          () => follow(id, Math.min(delay * 2, pollMs * 8)),
        );
      }, delay),
    );
  };

  const add = (request: GenerationRequest, provider: string, extras: JobExtras, retryOf?: string): string => {
    const id = newId();
    const at = now();
    const estimate = adapters.get(provider)?.estimate?.(request) ?? {};
    const expectedMs = extras.expectedMs ?? estimate.expectedMs;
    const cost = extras.cost ?? estimate.cost;
    const job: Job = {
      id,
      kind: request.kind,
      provider,
      modelId: request.modelId,
      request,
      snapshot: { state: "draft" },
      createdAt: at,
      updatedAt: at,
      ...(expectedMs === undefined ? {} : { expectedMs }),
      ...(cost === undefined ? {} : { cost }),
      ...(extras.parentId === undefined ? {} : { parentId: extras.parentId }),
      ...(retryOf === undefined ? {} : { retryOf }),
    };
    commit([job, ...jobs]);
    return id;
  };

  const send = (id: string) => {
    const job = find(id);
    if (job === undefined || job.snapshot.state !== "draft") return;
    const adapter = adapters.get(job.provider);
    if (adapter === undefined || job.request === undefined) {
      hear(id, errorSnapshot(`No adapter for ${job.provider}.`, "no_adapter"));
      return;
    }
    hear(id, { state: "submitted" });
    adapter.submit(job.request).then(
      ({ requestId, snapshot }) => {
        const current = find(id);
        // Canceled, or canceled and removed, while it was being sent: the provider stops it as soon as its id is known.
        if (current === undefined || isTerminal(current.snapshot.state)) {
          change(id, (kept) => ({ ...kept, requestId }));
          void adapter.cancel(requestId).catch(() => undefined);
          return;
        }
        change(id, (kept) => ({ ...kept, requestId }));
        hear(id, snapshot);
        follow(id, pollMs);
      },
      (error: unknown) => hear(id, errorSnapshot(message(error), codeOf(error))),
    );
  };

  return {
    getJobs: () => jobs,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    create: (request, provider, extras = {}) => add(request, provider, extras),
    send,
    submit(request, provider, extras = {}) {
      const id = add(request, provider, extras);
      send(id);
      return id;
    },
    async cancel(id) {
      const job = find(id);
      if (job === undefined || isTerminal(job.snapshot.state)) return;
      stop(id);
      hear(id, { state: "canceled" });
      const adapter = adapters.get(job.provider);
      if (adapter !== undefined && job.requestId !== undefined)
        await adapter.cancel(job.requestId).catch(() => undefined);
    },
    retry(id) {
      const job = find(id);
      const state = job?.snapshot.state;
      if (job === undefined || job.request === undefined || (state !== "failed" && state !== "canceled")) return null;
      const extras: JobExtras = {
        ...(job.parentId === undefined ? {} : { parentId: job.parentId }),
        ...(job.expectedMs === undefined ? {} : { expectedMs: job.expectedMs }),
        ...(job.cost === undefined ? {} : { cost: job.cost }),
      };
      const next = add(job.request, job.provider, extras, job.id);
      send(next);
      return next;
    },
    remove(id) {
      const job = find(id);
      if (job === undefined || (!isTerminal(job.snapshot.state) && job.snapshot.state !== "draft")) return;
      stop(id);
      commit(jobs.filter((other) => other.id !== id));
    },
    resume() {
      disposed = false;
      for (const job of jobs) {
        if (isTerminal(job.snapshot.state) || job.snapshot.state === "draft") continue;
        if (job.requestId === undefined)
          hear(job.id, errorSnapshot("The page was reloaded before the provider answered.", INTERRUPTED));
        else follow(job.id, 0);
      }
    },
    dispose() {
      disposed = true;
      for (const id of [...timers.keys()]) stop(id);
    },
  };
}

/** How long a job has taken: from its start, or from its creation while it waits, to its end or to now. */
export function elapsedMs(job: Job, now: number): number {
  const from = job.startedAt ?? job.createdAt;
  return Math.max(0, (job.finishedAt ?? now) - from);
}

/**
 * The share of a job done, from 0 to 1: what the provider reports, else the
 * share of its usual time spent, held below 95 % until it ends; null when
 * neither is known, or before it runs.
 */
export function jobProgress(job: Job, now: number): number | null {
  const { state, progress } = job.snapshot;
  if (state === "succeeded") return 1;
  if (state !== "running" && state !== "finalizing") return null;
  if (progress !== undefined) return Math.min(1, Math.max(0, progress));
  if (job.expectedMs === undefined || job.expectedMs <= 0) return null;
  return Math.min(0.95, elapsedMs(job, now) / job.expectedMs);
}

/** A duration as `m:ss`, or `h:mm:ss` past an hour. */
export function formatDuration(ms: number): string {
  const seconds = Math.max(0, Math.round(ms / 1000));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds / 60) % 60;
  const rest = String(seconds % 60).padStart(2, "0");
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, "0")}:${rest}` : `${minutes}:${rest}`;
}

/** The width over the height of what a job makes: its `aspect_ratio` or `aspectRatio` parameter ("16:9"), else one for its kind. */
export function jobAspect(job: Job): number {
  const wanted = job.request?.params?.["aspect_ratio"] ?? job.request?.params?.["aspectRatio"];
  const match = typeof wanted === "string" ? /^(\d+(?:\.\d+)?)[:/x](\d+(?:\.\d+)?)$/.exec(wanted) : null;
  if (match !== null) {
    const ratio = Number(match[1]) / Number(match[2]);
    if (Number.isFinite(ratio) && ratio > 0) return Math.min(4, Math.max(0.25, ratio));
  }
  return job.kind === "image" ? 1 : job.kind === "speech" ? 4 : 16 / 9;
}
