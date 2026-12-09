// The adapters Bodyshell ships, behind the one interface of jobs.ts: fal and
// Replicate for images and videos, ElevenLabs for speech, and an offline one
// that goes through every state without a key. fal, Replicate and ElevenLabs
// need a key: run them where the keys are, in the app's server or its desktop
// shell, never in the page. The page reaches them through `bridgeAdapter`, and
// the server answers with `answerAdapterCall`. docs/media.md, in the Bodyshell
// repository, describes them.
import {
  errorSnapshot,
  type FalQueueStatus,
  fromFalStatus,
  fromReplicatePrediction,
  type GenerationRequest,
  type JobCost,
  type JobKind,
  type JobOutput,
  type JobSnapshot,
  outputsOf,
  type ProviderAdapter,
  type ReplicatePrediction,
} from "./jobs.ts";

/** The `fetch` the adapters call: the platform's, or one given for a proxy or for tests. */
export type Fetcher = (url: string, init?: RequestInit) => Promise<Response>;

/** Copies a provider's file to where the app keeps its files, since providers' URLs expire, and gives the copy. */
export type KeepOutput = (output: JobOutput, requestId: string) => Promise<JobOutput>;

const platformFetch: Fetcher = (url, init) => fetch(url, init);

// A status the reading does not know leaves the job where it is: an earlier state is ignored.
const UNKNOWN: JobSnapshot = { state: "submitted" };

/** An error a provider answered with, carrying its HTTP status and its kind of error as `code`. */
function providerError(status: number, body: unknown): Error {
  const record = body !== null && typeof body === "object" ? (body as Record<string, unknown>) : {};
  const detail = record["detail"];
  let message = typeof body === "string" && body !== "" ? body.slice(0, 300) : `HTTP ${status}`;
  let code: string | undefined;
  if (typeof detail === "string") message = detail;
  else if (Array.isArray(detail) && detail.length > 0) {
    // fal's validation errors: a list of { msg, type }.
    const first = detail[0] as Record<string, unknown>;
    message = detail.map((item: Record<string, unknown>) => String(item["msg"] ?? "")).join("; ");
    if (typeof first["type"] === "string") code = first["type"];
  } else if (detail !== null && typeof detail === "object") {
    // ElevenLabs: { status, message }.
    const inner = detail as Record<string, unknown>;
    if (typeof inner["message"] === "string") message = inner["message"];
    if (typeof inner["status"] === "string") code = inner["status"];
  } else if (typeof record["error"] === "string") message = record["error"];
  return Object.assign(new Error(message), { status, code: code ?? `http_${status}` });
}

/** Calls a provider and reads its JSON answer; an answer that is not a success throws its error. */
async function request(fetcher: Fetcher, url: string, init: RequestInit): Promise<{ body: unknown; headers: Headers }> {
  const response = await fetcher(url, init);
  const text = await response.text();
  let body: unknown = text;
  try {
    body = text === "" ? null : JSON.parse(text);
  } catch {
    // Not JSON: the text itself.
  }
  if (!response.ok) throw providerError(response.status, body);
  return { body, headers: response.headers };
}

const withSignal = (init: RequestInit, signal: AbortSignal | undefined): RequestInit =>
  signal === undefined ? init : { ...init, signal };

/** What a request sends as the model's input: its parameters, and its prompt. */
function inputOf(generation: GenerationRequest): Record<string, unknown> {
  return { ...generation.params, ...(generation.prompt === undefined ? {} : { prompt: generation.prompt }) };
}

/** The end of a job: its files, kept by the app when it asks, or a failure when the provider gave none. */
async function finish(
  outputs: readonly JobOutput[],
  requestId: string,
  logs: readonly string[] | undefined,
  keep: KeepOutput | undefined,
): Promise<JobSnapshot> {
  if (outputs.length === 0) return errorSnapshot("The provider gave no file.", "no_output", logs);
  const kept = keep === undefined ? outputs : await Promise.all(outputs.map((output) => keep(output, requestId)));
  return { state: "succeeded", outputs: kept, ...(logs === undefined ? {} : { logs }) };
}

export interface FalOptions {
  readonly key: string;
  readonly fetch?: Fetcher;
  readonly keep?: KeepOutput;
  /** The queue's address. */
  readonly base?: string;
}

/**
 * fal's queue. The request id it keeps is the request's own path, such as
 * `fal-ai/flux/requests/<id>`: fal's URLs name the owner and the app, never
 * the endpoint. The result is fetched once the status says COMPLETED.
 */
export function falAdapter(options: FalOptions): ProviderAdapter {
  const base = (options.base ?? "https://queue.fal.run").replace(/\/+$/, "");
  const fetcher = options.fetch ?? platformFetch;
  const headers = { Authorization: `Key ${options.key}`, "Content-Type": "application/json" };
  const pathOf = (statusUrl: unknown, modelId: string, requestId: string) =>
    typeof statusUrl === "string" && statusUrl.startsWith(`${base}/`)
      ? statusUrl.slice(base.length + 1).replace(/\/status(?:\?.*)?$/, "")
      : `${modelId.split("/").slice(0, 2).join("/")}/requests/${requestId}`;
  return {
    id: "fal",
    async submit(generation, signal) {
      const { body } = await request(
        fetcher,
        `${base}/${generation.modelId}`,
        withSignal({ method: "POST", headers, body: JSON.stringify(inputOf(generation)) }, signal),
      );
      const answer = (body ?? {}) as { request_id?: unknown; status_url?: unknown; queue_position?: unknown };
      if (typeof answer.request_id !== "string") throw new Error("fal answered without a request id.");
      const queuePosition = typeof answer.queue_position === "number" ? { queuePosition: answer.queue_position } : {};
      return {
        requestId: pathOf(answer.status_url, generation.modelId, answer.request_id),
        snapshot: { state: "queued", ...queuePosition },
      };
    },
    async status(requestId, signal) {
      const { body } = await request(fetcher, `${base}/${requestId}/status?logs=1`, withSignal({ headers }, signal));
      const snapshot = fromFalStatus(body as FalQueueStatus);
      if (snapshot === null) return UNKNOWN;
      if (snapshot.state !== "finalizing") return snapshot;
      const result = await request(fetcher, `${base}/${requestId}`, withSignal({ headers }, signal));
      return finish(outputsOf(result.body), requestId, snapshot.logs, options.keep);
    },
    async cancel(requestId) {
      await request(fetcher, `${base}/${requestId}/cancel`, { method: "PUT", headers });
    },
  };
}

export interface ReplicateOptions {
  readonly token: string;
  readonly fetch?: Fetcher;
  readonly keep?: KeepOutput;
  /** The API's address. */
  readonly base?: string;
}

/**
 * Replicate's predictions. A model id `owner/name` runs the model's latest
 * version; `owner/name:version` runs that version. Its output URLs expire
 * after an hour: give `keep` to copy them.
 */
export function replicateAdapter(options: ReplicateOptions): ProviderAdapter {
  const base = (options.base ?? "https://api.replicate.com/v1").replace(/\/+$/, "");
  const fetcher = options.fetch ?? platformFetch;
  const headers = { Authorization: `Bearer ${options.token}`, "Content-Type": "application/json" };
  const read = (body: unknown) => (body ?? {}) as ReplicatePrediction & { id?: unknown };
  return {
    id: "replicate",
    async submit(generation, signal) {
      const [model = "", version] = generation.modelId.split(":");
      const url = version === undefined ? `${base}/models/${model}/predictions` : `${base}/predictions`;
      const payload = version === undefined ? { input: inputOf(generation) } : { version, input: inputOf(generation) };
      const { body } = await request(
        fetcher,
        url,
        withSignal({ method: "POST", headers, body: JSON.stringify(payload) }, signal),
      );
      const prediction = read(body);
      if (typeof prediction.id !== "string") throw new Error("Replicate answered without a prediction id.");
      return { requestId: prediction.id, snapshot: fromReplicatePrediction(prediction) ?? UNKNOWN };
    },
    async status(requestId, signal) {
      const { body } = await request(
        fetcher,
        `${base}/predictions/${encodeURIComponent(requestId)}`,
        withSignal({ headers }, signal),
      );
      const snapshot = fromReplicatePrediction(read(body));
      if (snapshot === null) return UNKNOWN;
      if (snapshot.state !== "finalizing") return snapshot;
      return finish(snapshot.outputs ?? [], requestId, snapshot.logs, options.keep);
    },
    async cancel(requestId) {
      await request(fetcher, `${base}/predictions/${encodeURIComponent(requestId)}/cancel`, {
        method: "POST",
        headers,
      });
    },
  };
}

/** The character timings of an ElevenLabs answer: what `wordsFromCharacters` (media.ts) reads. */
export interface SpeechTimings {
  readonly characters: readonly string[];
  readonly character_start_times_seconds: readonly number[];
  readonly character_end_times_seconds: readonly number[];
}

/** Speech an ElevenLabs answer brought, for the app to keep. */
export interface Speech {
  readonly requestId: string;
  readonly audio: Uint8Array;
  readonly mediaType: string;
  /** The timings of the text as written; null when the answer has none. */
  readonly alignment: SpeechTimings | null;
}

export interface ElevenLabsOptions {
  readonly key: string;
  /** Keeps the audio, and the timings with the segment it belongs to; gives the file kept. */
  readonly store: (speech: Speech) => Promise<JobOutput>;
  readonly fetch?: Fetcher;
  /** The API's address. */
  readonly base?: string;
  /** ElevenLabs' `output_format`. */
  readonly outputFormat?: string;
}

const AUDIO_TYPES: ReadonlyArray<readonly [RegExp, string]> = [
  [/^mp3/, "audio/mpeg"],
  [/^wav/, "audio/wav"],
  [/^opus/, "audio/opus"],
  [/^pcm/, "audio/pcm"],
  [/^(ulaw|alaw)/, "audio/basic"],
];

/**
 * ElevenLabs' speech with timestamps. The request's prompt is the text, its
 * model id the speech model, and its `voiceId` parameter the voice; the other
 * parameters (`voice_settings`, `language_code`…) go as they are. The answer
 * comes in one piece: the job is finalizing while `store` keeps the audio,
 * then it succeeds. What is being kept lives in this process: a restart loses it.
 */
export function elevenLabsAdapter(options: ElevenLabsOptions): ProviderAdapter {
  const base = (options.base ?? "https://api.elevenlabs.io").replace(/\/+$/, "");
  const fetcher = options.fetch ?? platformFetch;
  const format = options.outputFormat ?? "mp3_44100_128";
  const mediaType = AUDIO_TYPES.find(([pattern]) => pattern.test(format))?.[1] ?? "application/octet-stream";
  const kept = new Map<string, JobSnapshot>();
  let count = 0;
  return {
    id: "elevenlabs",
    async submit(generation, signal) {
      const { voiceId, ...rest } = generation.params ?? {};
      if (typeof voiceId !== "string" || voiceId === "")
        throw Object.assign(new Error("A voiceId parameter is needed."), { code: "no_voice" });
      const url = `${base}/v1/text-to-speech/${encodeURIComponent(voiceId)}/with-timestamps?output_format=${encodeURIComponent(format)}`;
      const payload = { ...rest, text: generation.prompt ?? "", model_id: generation.modelId };
      const { body, headers } = await request(
        fetcher,
        url,
        withSignal(
          {
            method: "POST",
            headers: { "xi-api-key": options.key, "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          },
          signal,
        ),
      );
      const answer = (body ?? {}) as { audio_base64?: unknown; alignment?: SpeechTimings | null };
      if (typeof answer.audio_base64 !== "string") throw new Error("ElevenLabs answered without audio.");
      const requestId = headers.get("request-id") ?? `elevenlabs-${Date.now()}-${(count += 1)}`;
      const audio = Uint8Array.from(atob(answer.audio_base64), (character) => character.charCodeAt(0));
      kept.set(requestId, { state: "finalizing" });
      options.store({ requestId, audio, mediaType, alignment: answer.alignment ?? null }).then(
        (output) => kept.set(requestId, { state: "succeeded", outputs: [output] }),
        (error: unknown) =>
          kept.set(requestId, errorSnapshot(error instanceof Error ? error.message : String(error), "store_failed")),
      );
      return { requestId, snapshot: { state: "finalizing" } };
    },
    async status(requestId) {
      return kept.get(requestId) ?? errorSnapshot("The speech was lost before it was kept.", "lost");
    },
    async cancel(requestId) {
      kept.delete(requestId);
    },
  };
}

/** How an offline job ends: the `outcome` parameter of its request, `succeeded` when absent. */
export type OfflineOutcome = "succeeded" | "failed" | "blocked";

export interface OfflineOptions {
  /** The file to give back for each kind, such as the samples in `public/samples`; a drawing, or a short tone, otherwise. */
  readonly samples?: Partial<Record<JobKind, JobOutput>>;
  readonly now?: () => number;
  /** Stretches every step: 2 makes a job twice as long. */
  readonly pace?: number;
}

// When each state of an offline job begins, in milliseconds from its submission.
const STARTING_MS = 1200;
const RUNNING_MS = 2000;
const FINALIZING_MS = 6000;
const DONE_MS = 7000;
const FAILS_MS = 4000;

const OFFLINE_COSTS: Readonly<Record<JobKind, number>> = { image: 1, video: 5, speech: 0.5, render: 2 };

/** The hue of a prompt, so that each drawing differs. */
function hueOf(text: string): number {
  let hash = 0;
  for (const character of text) hash = (hash * 31 + (character.codePointAt(0) ?? 0)) % 360;
  return hash;
}

/** A drawing at the request's aspect ratio, standing for an image or a video. */
function drawing(generation: GenerationRequest): JobOutput {
  const wanted = generation.params?.["aspect_ratio"] ?? generation.params?.["aspectRatio"];
  const match = typeof wanted === "string" ? /^(\d+)[:/x](\d+)$/.exec(wanted) : null;
  const [width, height] =
    match === null ? (generation.kind === "image" ? [1, 1] : [16, 9]) : [Number(match[1]), Number(match[2])];
  const hue = hueOf(generation.prompt ?? generation.modelId);
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width * 40} ${height * 40}">` +
    `<defs><linearGradient id="g" x2="1" y2="1"><stop offset="0" stop-color="hsl(${hue} 55% 45%)"/>` +
    `<stop offset="1" stop-color="hsl(${(hue + 60) % 360} 55% 30%)"/></linearGradient></defs>` +
    `<rect width="100%" height="100%" fill="url(#g)"/></svg>`;
  return { url: `data:image/svg+xml,${encodeURIComponent(svg)}`, mediaType: "image/svg+xml" };
}

/** Half a second of a tone, as an 8-bit WAV file, standing for speech. */
function tone(): JobOutput {
  const rate = 8000;
  const samples = rate / 2;
  const bytes = new Uint8Array(44 + samples);
  const view = new DataView(bytes.buffer);
  const text = (offset: number, value: string) => {
    for (let index = 0; index < value.length; index++) bytes[offset + index] = value.charCodeAt(index);
  };
  text(0, "RIFF");
  view.setUint32(4, 36 + samples, true);
  text(8, "WAVE");
  text(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate, true);
  view.setUint16(32, 1, true);
  view.setUint16(34, 8, true);
  text(36, "data");
  view.setUint32(40, samples, true);
  for (let index = 0; index < samples; index++) {
    const fade = Math.min(1, index / 400, (samples - index) / 400);
    bytes[44 + index] = Math.round(128 + 60 * fade * Math.sin((2 * Math.PI * 440 * index) / rate));
  }
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return { url: `data:audio/wav;base64,${btoa(binary)}`, mediaType: "audio/wav" };
}

/** The log of an offline job, up to a time. */
function offlineLogs(elapsed: number, pace: number): string[] {
  const lines = ["Queued"];
  if (elapsed >= STARTING_MS * pace) lines.push("Worker starting");
  if (elapsed >= RUNNING_MS * pace) {
    const steps = Math.min(8, Math.floor((elapsed - RUNNING_MS * pace) / (((FINALIZING_MS - RUNNING_MS) * pace) / 8)));
    for (let step = 1; step <= steps; step++) lines.push(`Step ${step} of 8`);
  }
  if (elapsed >= FINALIZING_MS * pace) lines.push("Saving the file");
  return lines;
}

/**
 * An adapter without a provider or a key, for the gallery, demos and tests:
 * a job waits in a queue, starts, runs with its progress, finalizes and
 * succeeds in about seven seconds; with the `outcome` parameter, it fails
 * while running, or is blocked as it starts. Where a job stands follows from
 * its request id and the time alone, so a reload finds it where it was.
 */
export function offlineAdapter(options: OfflineOptions = {}): ProviderAdapter {
  const now = options.now ?? (() => Date.now());
  const pace = options.pace ?? 1;
  const requests = new Map<string, GenerationRequest>();
  const canceled = new Set<string>();
  let count = 0;
  const parse = (requestId: string) => {
    const [prefix, kind, outcome, started] = requestId.split(":");
    if (prefix !== "offline" || kind === undefined || outcome === undefined || started === undefined) return null;
    return { kind: kind as JobKind, outcome: outcome as OfflineOutcome, started: Number(started) };
  };
  return {
    id: "offline",
    async submit(generation) {
      const wanted = generation.params?.["outcome"];
      const outcome: OfflineOutcome = wanted === "failed" || wanted === "blocked" ? wanted : "succeeded";
      const requestId = `offline:${generation.kind}:${outcome}:${now()}:${(count += 1)}`;
      requests.set(requestId, generation);
      return { requestId, snapshot: { state: "queued", queuePosition: 2 } };
    },
    async status(requestId) {
      const job = parse(requestId);
      if (job === null) return errorSnapshot("This request is not an offline one.", "unknown_request");
      if (canceled.has(requestId)) return { state: "canceled" };
      const elapsed = now() - job.started;
      const logs = offlineLogs(elapsed, pace);
      if (job.outcome === "blocked" && elapsed >= RUNNING_MS * pace) {
        return errorSnapshot("The offline model refuses this prompt, as asked.", "content_policy", logs);
      }
      if (job.outcome === "failed" && elapsed >= FAILS_MS * pace) {
        return errorSnapshot("The offline model failed, as asked.", "offline_failure", logs);
      }
      if (elapsed < STARTING_MS * pace)
        return { state: "queued", queuePosition: Math.max(0, 2 - Math.floor(elapsed / (400 * pace))), logs };
      if (elapsed < RUNNING_MS * pace) return { state: "starting", logs };
      if (elapsed < FINALIZING_MS * pace) {
        return {
          state: "running",
          progress: (elapsed - RUNNING_MS * pace) / ((FINALIZING_MS - RUNNING_MS) * pace),
          logs,
        };
      }
      if (elapsed < DONE_MS * pace) return { state: "finalizing", logs };
      const generation = requests.get(requestId) ?? { kind: job.kind, modelId: "offline" };
      const output = options.samples?.[job.kind] ?? (job.kind === "speech" ? tone() : drawing(generation));
      return { state: "succeeded", outputs: [output], logs };
    },
    async cancel(requestId) {
      canceled.add(requestId);
    },
    estimate(generation) {
      const cost: JobCost = { amount: OFFLINE_COSTS[generation.kind], unit: "credits" };
      return { expectedMs: (DONE_MS - RUNNING_MS) * pace, cost };
    },
  };
}

/** A call from the page to the adapters that hold the keys. */
export type AdapterCall =
  | { readonly provider: string; readonly op: "submit"; readonly request: GenerationRequest }
  | { readonly provider: string; readonly op: "status"; readonly requestId: string }
  | { readonly provider: string; readonly op: "cancel"; readonly requestId: string };

/**
 * An adapter in the page that hands every call to the adapter of the same id
 * where the keys are: `send` posts the call to the app's server, or to its
 * desktop shell, which answers it with `answerAdapterCall`, and gives back the
 * answer, or throws the error it reports.
 */
export function bridgeAdapter(id: string, send: (call: AdapterCall) => Promise<unknown>): ProviderAdapter {
  return {
    id,
    async submit(generation) {
      return (await send({ provider: id, op: "submit", request: generation })) as {
        requestId: string;
        snapshot: JobSnapshot;
      };
    },
    async status(requestId) {
      return (await send({ provider: id, op: "status", requestId })) as JobSnapshot;
    },
    async cancel(requestId) {
      await send({ provider: id, op: "cancel", requestId });
    },
  };
}

const callError = (text: string, code: string) => Object.assign(new Error(text), { code });

/** Answers a call from the page with the adapter it names; a call that is not one throws, with the code `bad_call`. */
export async function answerAdapterCall(adapters: ReadonlyArray<ProviderAdapter>, call: unknown): Promise<unknown> {
  const record = call !== null && typeof call === "object" ? (call as Record<string, unknown>) : {};
  const { provider, op, requestId } = record;
  const adapter = adapters.find((candidate) => candidate.id === provider);
  if (typeof provider !== "string") throw callError("The call names no provider.", "bad_call");
  if (adapter === undefined) throw callError(`No adapter for ${provider}.`, "no_adapter");
  if (op === "submit") {
    const generation = record["request"] as Partial<GenerationRequest> | undefined;
    if (generation === undefined || typeof generation.kind !== "string" || typeof generation.modelId !== "string") {
      throw callError("The call has no request.", "bad_call");
    }
    return adapter.submit(generation as GenerationRequest);
  }
  if (typeof requestId !== "string") throw callError("The call has no request id.", "bad_call");
  if (op === "status") return adapter.status(requestId);
  if (op === "cancel") {
    await adapter.cancel(requestId);
    return { ok: true };
  }
  throw callError(`Unknown operation: ${String(op)}.`, "bad_call");
}
