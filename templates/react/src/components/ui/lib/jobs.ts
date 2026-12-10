// The life of a generation job, whatever makes it: an image or video model, a
// speech model or a render. Ten states, which only move forward; one adapter
// per provider turns its statuses into them, so the components show the same
// states for fal, Replicate or a local render. docs/media.md, in the Bodyshell
// repository, describes them for every stack.

/** The ten states of a job, in the order they can follow one another. */
export const JOB_STATES = [
  "draft",
  "submitted",
  "queued",
  "starting",
  "running",
  "finalizing",
  "succeeded",
  "failed",
  "blocked",
  "canceled",
] as const;

/** Where a job stands. */
export type JobState = (typeof JOB_STATES)[number];

const RANK: Readonly<Record<JobState, number>> = {
  draft: 0,
  submitted: 1,
  queued: 2,
  starting: 3,
  running: 4,
  finalizing: 5,
  succeeded: 6,
  failed: 6,
  blocked: 6,
  canceled: 6,
};

/** True for the four states a job never leaves: a retry is a new job. */
export function isTerminal(state: JobState): boolean {
  return RANK[state] === RANK.succeeded;
}

/**
 * True when a job may go from one state to another: forward only, and never
 * out of a terminal state. Providers skip states, so a jump is allowed.
 */
export function canAdvance(from: JobState, to: JobState): boolean {
  return !isTerminal(from) && RANK[to] > RANK[from];
}

/** What a job makes. */
export type JobKind = "image" | "video" | "speech" | "render";

/** A file a job made. */
export interface JobOutput {
  /** Where it is: the provider's URL, which may expire, until the app keeps its own copy. */
  readonly url: string;
  /** Its media type, such as `video/mp4`, when known. */
  readonly mediaType?: string;
}

/** Why a job failed or was blocked. */
export interface JobError {
  readonly message: string;
  /** The provider's machine-readable kind of error, when it gives one. */
  readonly code?: string;
}

/** What an adapter learns from its provider at one moment. */
export interface JobSnapshot {
  readonly state: JobState;
  /** The place in the provider's queue, while queued. */
  readonly queuePosition?: number;
  /** From 0 to 1, only when the provider reports it. */
  readonly progress?: number;
  readonly logs?: readonly string[];
  readonly outputs?: readonly JobOutput[];
  readonly error?: JobError;
  /** Why the provider refused the request or its result (its content policy), when blocked. */
  readonly blockedReason?: string;
}

/** The cost of a job, in the provider's or the app's unit. */
export interface JobCost {
  readonly amount: number;
  /** "credits", "USD"… */
  readonly unit: string;
}

/** A job as the app keeps it, saved with the provider's request id so that a reload resumes it. */
export interface Job {
  readonly id: string;
  readonly kind: JobKind;
  /** The adapter that runs it: "fal", "replicate", "elevenlabs", "offline"… */
  readonly provider: string;
  readonly modelId: string;
  /** The provider's id for the request, once it is submitted. */
  readonly requestId?: string;
  /** The latest news from the provider: a new state replaces the details of the old one. */
  readonly snapshot: JobSnapshot;
  /** Epoch milliseconds. */
  readonly createdAt: number;
  readonly updatedAt: number;
  /** When it started, for the elapsed time. */
  readonly startedAt?: number;
  readonly finishedAt?: number;
  /** How long such a job usually takes, shown while the provider gives no progress. */
  readonly expectedMs?: number;
  readonly cost?: JobCost;
  /** What was asked, kept to retry with the same settings. */
  readonly request?: GenerationRequest;
  /** The job this one retries. */
  readonly retryOf?: string;
  /** The result this one starts from: an extension, a remix, an upscale. */
  readonly parentId?: string;
}

/**
 * The job after news from its provider. News that would move it back (a late
 * answer to an earlier poll) or out of a terminal state is ignored: the job
 * comes back as it was. The first state from `starting` on sets `startedAt`,
 * and a terminal state sets `finishedAt`.
 */
export function advanceJob(job: Job, snapshot: JobSnapshot, now: number): Job {
  const from = job.snapshot.state;
  if (snapshot.state !== from && !canAdvance(from, snapshot.state)) return job;
  return {
    ...job,
    snapshot,
    updatedAt: now,
    ...(job.startedAt === undefined && RANK[snapshot.state] >= RANK.starting ? { startedAt: now } : {}),
    ...(job.finishedAt === undefined && isTerminal(snapshot.state) ? { finishedAt: now } : {}),
  };
}

/** What a component asks a provider to make. */
export interface GenerationRequest {
  readonly kind: JobKind;
  readonly modelId: string;
  readonly prompt?: string;
  /** The model's other parameters: aspect ratio, duration, seed, count… */
  readonly params?: Readonly<Record<string, unknown>>;
}

/** What a job will likely take: how long, and what it will cost. */
export interface JobEstimate {
  readonly expectedMs?: number;
  readonly cost?: JobCost;
}

/**
 * One provider behind one interface. An adapter runs where the keys are, in
 * the app's server or its desktop shell, never in the page. When the provider
 * is done, `status` reports `finalizing` until the adapter holds the outputs,
 * then `succeeded` with them.
 */
export interface ProviderAdapter {
  /** "fal", "replicate", "elevenlabs", "offline"… */
  readonly id: string;
  /** Sends the request; the provider's id comes back, to be saved with the job. */
  submit(
    request: GenerationRequest,
    signal?: AbortSignal,
  ): Promise<{ readonly requestId: string; readonly snapshot: JobSnapshot }>;
  /** Asks where a request stands; also what resumes a job after a reload. */
  status(requestId: string, signal?: AbortSignal): Promise<JobSnapshot>;
  cancel(requestId: string): Promise<void>;
  /** How long a request usually takes and what it costs, when the adapter knows. */
  estimate?(request: GenerationRequest): JobEstimate;
}

// The fields that have a value: an optional property stays absent rather than undefined.
function defined<T extends object>(fields: T): { [K in keyof T]?: Exclude<T[K], undefined> } {
  return Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== undefined)) as {
    [K in keyof T]?: Exclude<T[K], undefined>;
  };
}

const POLICY = /content.?policy|nsfw|safety|moderat|flagged|sensitive|inappropriate/i;

/** True when a provider's error says it refused the request or its result on content grounds. */
export function isPolicyRefusal(message: string, code?: string): boolean {
  return POLICY.test(code ?? "") || POLICY.test(message);
}

/** A failure, or a refusal on content grounds: blocked, never retried by itself. */
export function errorSnapshot(message: string, code?: string, logs?: readonly string[]): JobSnapshot {
  const error: JobError = { message, ...defined({ code }) };
  return isPolicyRefusal(message, code)
    ? { state: "blocked", error, blockedReason: code ?? "content_policy", ...defined({ logs }) }
    : { state: "failed", error, ...defined({ logs }) };
}

const MEDIA_TYPES: Readonly<Record<string, string>> = {
  mp4: "video/mp4",
  webm: "video/webm",
  mov: "video/quicktime",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
  mp3: "audio/mpeg",
  wav: "audio/wav",
  ogg: "audio/ogg",
  flac: "audio/flac",
};

function output(url: string, contentType: string | undefined): JobOutput {
  const extension = /\.([a-z0-9]+)(?:[?#]|$)/i.exec(url)?.[1]?.toLowerCase();
  const mediaType = contentType ?? (extension === undefined ? undefined : MEDIA_TYPES[extension]);
  return { url, ...defined({ mediaType }) };
}

/**
 * The files in a provider's output: a URL, a list of URLs, or objects holding
 * them, where a `url` beside a `content_type` (fal's files) gives its type.
 */
export function outputsOf(value: unknown): JobOutput[] {
  const outputs: JobOutput[] = [];
  const visit = (item: unknown): void => {
    if (typeof item === "string") {
      if (/^https?:\/\//i.test(item)) outputs.push(output(item, undefined));
    } else if (Array.isArray(item)) {
      item.forEach(visit);
    } else if (item !== null && typeof item === "object") {
      const record = item as Record<string, unknown>;
      if (typeof record.url === "string" && typeof record.content_type === "string") {
        outputs.push(output(record.url, record.content_type));
      } else {
        Object.values(record).forEach(visit);
      }
    }
  };
  visit(value);
  return outputs;
}

/** A fal queue status (`GET …/requests/{request_id}/status?logs=1`). */
export interface FalQueueStatus {
  readonly status: string;
  readonly queue_position?: number | null;
  readonly logs?: readonly { readonly message: string }[] | null;
  readonly error?: string | null;
  readonly error_type?: string | null;
}

/**
 * The news in a fal status, or null for a status it does not know: keep the
 * state. fal says COMPLETED for a failure too, with the message in `error` and
 * its kind in `error_type`. Without an error, the result waits at the response
 * URL, and the job is finalizing until the adapter has fetched it. fal has no
 * cancelled status: after a cancel request, the adapter reports `canceled`.
 */
export function fromFalStatus(status: FalQueueStatus): JobSnapshot | null {
  const logs = status.logs?.map((line) => line.message);
  switch (status.status) {
    case "IN_QUEUE":
      return { state: "queued", ...defined({ queuePosition: status.queue_position ?? undefined, logs }) };
    case "IN_PROGRESS":
      return { state: "running", ...defined({ logs }) };
    case "COMPLETED":
      return status.error
        ? errorSnapshot(status.error, status.error_type ?? undefined, logs)
        : { state: "finalizing", ...defined({ logs }) };
    default:
      return null;
  }
}

/** A Replicate prediction (`GET /v1/predictions/{id}`). */
export interface ReplicatePrediction {
  readonly status: string;
  readonly logs?: string | null;
  readonly error?: string | null;
  readonly output?: unknown;
}

/**
 * The news in a Replicate prediction, or null for a status it does not know.
 * `starting` lasts while a worker boots. A success carries its output URLs,
 * which expire: the job is finalizing until the app has copied them. A
 * deadline (`Cancel-After`) ends as `canceled`.
 */
export function fromReplicatePrediction(prediction: ReplicatePrediction): JobSnapshot | null {
  const logs = prediction.logs ? prediction.logs.split(/\r?\n/).filter((line) => line !== "") : undefined;
  switch (prediction.status) {
    case "starting":
      return { state: "starting", ...defined({ logs }) };
    case "processing":
      return { state: "running", ...defined({ logs }) };
    case "succeeded":
      return { state: "finalizing", outputs: outputsOf(prediction.output), ...defined({ logs }) };
    case "failed":
      return errorSnapshot(prediction.error ?? "The prediction failed.", undefined, logs);
    case "canceled":
      return { state: "canceled", ...defined({ logs }) };
    default:
      return null;
  }
}
