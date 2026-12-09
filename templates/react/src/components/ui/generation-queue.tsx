// The generation jobs in progress and done, shown the same for every provider.
// Each has a tile at the shape of the result, its state, the time spent or the
// usual time, the cost, the log to unfold, and Cancel, Retry and Remove. It
// follows a job queue (lib/job-queue.ts), which keeps the jobs across a
// reload; the adapters it sends through are in lib/provider-adapters.ts.
import { cn } from "cn";
import {
  AudioLinesIcon,
  BanIcon,
  ChevronDownIcon,
  CircleAlertIcon,
  ClapperboardIcon,
  ImageIcon,
  RotateCcwIcon,
  ShieldAlertIcon,
  SparklesIcon,
  Trash2Icon,
  XIcon,
} from "lucide-react";
import { type ComponentType, useEffect, useRef, useState, useSyncExternalStore } from "react";

import { Badge } from "./badge.tsx";
import { Button } from "./button.tsx";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "./collapsible.tsx";
import { elapsedMs, formatDuration, jobAspect, type JobQueue, jobProgress } from "./lib/job-queue.ts";
import { isTerminal, type Job, type JobKind, type JobState } from "./lib/jobs.ts";
import { Progress } from "./progress.tsx";

export {
  answerAdapterCall,
  bridgeAdapter,
  elevenLabsAdapter,
  falAdapter,
  offlineAdapter,
  replicateAdapter,
} from "./lib/provider-adapters.ts";
export { createJobQueue } from "./lib/job-queue.ts";

export interface GenerationQueueLabels {
  /** Names the list. */
  readonly list: string;
  readonly empty: string;
  readonly states: Readonly<Record<JobState, string>>;
  readonly kinds: Readonly<Record<JobKind, string>>;
  readonly queuePosition: (position: number) => string;
  /** The time spent, while the usual time is unknown. */
  readonly elapsed: (time: string) => string;
  /** The time spent, and the usual time. */
  readonly elapsedOf: (time: string, expected: string) => string;
  /** The time an ended job took. */
  readonly took: (time: string) => string;
  readonly cost: (amount: number, unit: string) => string;
  /** Names the progress bar. */
  readonly progress: string;
  readonly logs: (lines: number) => string;
  /** Sends a draft. */
  readonly send: string;
  readonly cancel: string;
  readonly retry: string;
  readonly remove: string;
  /** Opens a result. */
  readonly open: string;
  /** Says what a blocked job needs: a changed request. */
  readonly blockedHint: string;
  /** Texts for the kinds of error the queue and the shipped adapters report, by code; others show the provider's message. */
  readonly errors: Readonly<Partial<Record<string, string>>>;
  /** Says a job ended: its kind and its state. */
  readonly ended: (kind: string, state: string) => string;
}

/** The jobs of a queue, the newest first, following its changes. */
export function useJobs(queue: JobQueue): ReadonlyArray<Job> {
  return useSyncExternalStore(queue.subscribe, queue.getJobs);
}

const KIND_ICONS: Readonly<Record<JobKind, ComponentType<{ className?: string }>>> = {
  image: ImageIcon,
  video: ClapperboardIcon,
  speech: AudioLinesIcon,
  render: SparklesIcon,
};

const BADGES: Readonly<Partial<Record<JobState, "success" | "destructive" | "warning" | "outline">>> = {
  succeeded: "success",
  failed: "destructive",
  blocked: "warning",
  canceled: "outline",
  draft: "outline",
};

const isActive = (job: Job) => !isTerminal(job.snapshot.state) && job.snapshot.state !== "draft";

function Tile({
  job,
  labels,
  onOpen,
}: {
  readonly job: Job;
  readonly labels: GenerationQueueLabels;
  readonly onOpen?: (job: Job) => void;
}) {
  const { state, outputs } = job.snapshot;
  const output = outputs?.[0];
  const KindIcon = KIND_ICONS[job.kind];
  const shown = output !== undefined && (state === "succeeded" || state === "finalizing");
  const visual = shown && /^(image|video)\//.test(output.mediaType ?? "") ? output : undefined;
  const inner = visual?.mediaType?.startsWith("video/") ? (
    <video src={visual.url} muted loop playsInline preload="metadata" className="size-full object-cover" />
  ) : visual !== undefined ? (
    <img src={visual.url} alt="" className="size-full object-cover" />
  ) : (
    <span className="grid size-full place-items-center">
      {state === "failed" ? (
        <CircleAlertIcon aria-hidden className="size-5 text-destructive" />
      ) : state === "blocked" ? (
        <ShieldAlertIcon aria-hidden className="size-5" />
      ) : state === "canceled" ? (
        <BanIcon aria-hidden className="size-5" />
      ) : (
        <KindIcon aria-hidden className="size-5" />
      )}
    </span>
  );
  const tile = cn(
    "relative w-28 overflow-hidden rounded-md border text-muted-foreground",
    state === "draft" && "border-dashed",
    isActive(job) && state !== "finalizing" && "animate-pulse bg-muted",
    state === "finalizing" && "bg-muted",
    state === "failed" && "border-destructive/40 bg-destructive/10",
    state === "blocked" && "bg-muted backdrop-blur-sm",
    state === "canceled" && "bg-muted opacity-60",
  );
  // A tall result gets a shorter tile, so that the rows stay even.
  const style = { aspectRatio: String(Math.max(jobAspect(job), 0.75)) };
  if (state === "succeeded" && visual !== undefined && onOpen !== undefined) {
    return (
      <button
        type="button"
        aria-label={labels.open}
        onClick={() => onOpen(job)}
        style={style}
        className={cn(tile, "outline-none focus-visible:ring-3 focus-visible:ring-ring/50")}
      >
        {inner}
      </button>
    );
  }
  return (
    <div aria-hidden style={style} className={tile}>
      {inner}
    </div>
  );
}

function Row({
  job,
  now,
  queue,
  labels,
  onOpen,
}: {
  readonly job: Job;
  readonly now: number;
  readonly queue: JobQueue;
  readonly labels: GenerationQueueLabels;
  readonly onOpen?: (job: Job) => void;
}) {
  const { state, queuePosition, logs, error, outputs } = job.snapshot;
  const progress = jobProgress(job, now);
  const time = formatDuration(elapsedMs(job, now));
  const facts = [
    state === "queued" && queuePosition !== undefined ? labels.queuePosition(queuePosition) : null,
    isTerminal(state) && job.startedAt !== undefined
      ? labels.took(time)
      : isActive(job) && state !== "queued"
        ? job.expectedMs === undefined
          ? labels.elapsed(time)
          : labels.elapsedOf(time, formatDuration(job.expectedMs))
        : null,
    job.cost === undefined ? null : labels.cost(job.cost.amount, job.cost.unit),
  ].filter((fact): fact is string => fact !== null);
  const audio = state === "succeeded" ? outputs?.find((output) => output.mediaType?.startsWith("audio/")) : undefined;
  return (
    <li className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3 rounded-lg border bg-card p-3 text-card-foreground">
      <Tile job={job} labels={labels} {...(onOpen === undefined ? {} : { onOpen })} />
      <div className="grid min-w-0 gap-1.5">
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate text-sm font-medium">
            {labels.kinds[job.kind]} · <span className="font-mono text-xs text-muted-foreground">{job.modelId}</span>
          </span>
          <Badge variant={BADGES[state] ?? "secondary"} className="ml-auto">
            {labels.states[state]}
          </Badge>
        </div>
        {job.request?.prompt !== undefined && job.request.prompt !== "" && (
          <p className="line-clamp-2 text-sm text-muted-foreground">{job.request.prompt}</p>
        )}
        {(state === "starting" || state === "running" || state === "finalizing") && (
          <Progress value={progress === null ? null : Math.round(progress * 100)} aria-label={labels.progress} />
        )}
        {facts.length > 0 && <p className="text-xs text-muted-foreground tabular-nums">{facts.join(" · ")}</p>}
        {error !== undefined && (state === "failed" || state === "blocked") && (
          <p className={cn("text-xs", state === "failed" ? "text-destructive" : "text-foreground")}>
            {(error.code === undefined ? undefined : labels.errors[error.code]) ?? error.message}
            {state === "blocked" && ` ${labels.blockedHint}`}
          </p>
        )}
        {audio !== undefined && <audio controls src={audio.url} preload="metadata" className="h-8 w-full" />}
        <div className="flex flex-wrap items-center gap-1">
          {state === "draft" && (
            <Button size="xs" onClick={() => queue.send(job.id)}>
              <SparklesIcon data-icon="inline-start" />
              {labels.send}
            </Button>
          )}
          {isActive(job) && (
            <Button size="xs" variant="outline" onClick={() => void queue.cancel(job.id)}>
              <XIcon data-icon="inline-start" />
              {labels.cancel}
            </Button>
          )}
          {(state === "failed" || state === "canceled") && job.request !== undefined && (
            <Button size="xs" variant="outline" onClick={() => queue.retry(job.id)}>
              <RotateCcwIcon data-icon="inline-start" />
              {labels.retry}
            </Button>
          )}
          {(isTerminal(state) || state === "draft") && (
            <Button size="xs" variant="ghost" onClick={() => queue.remove(job.id)}>
              <Trash2Icon data-icon="inline-start" />
              {labels.remove}
            </Button>
          )}
          {logs !== undefined && logs.length > 0 && (
            <Collapsible className="grid w-full grid-cols-[minmax(0,1fr)]">
              <CollapsibleTrigger className="group/trigger flex w-fit items-center gap-1 rounded-md py-0.5 text-xs text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50">
                {labels.logs(logs.length)}
                <ChevronDownIcon
                  aria-hidden
                  className="size-3.5 transition-transform group-data-panel-open/trigger:rotate-180"
                />
              </CollapsibleTrigger>
              <CollapsibleContent>
                <pre className="mt-1 max-h-40 overflow-auto rounded-md bg-muted p-2 font-mono text-xs whitespace-pre-wrap">
                  {logs.join("\n")}
                </pre>
              </CollapsibleContent>
            </Collapsible>
          )}
        </div>
      </div>
    </li>
  );
}

function GenerationQueue({
  queue,
  labels,
  onOpen,
  className,
}: {
  readonly queue: JobQueue;
  readonly labels: GenerationQueueLabels;
  /** Opens a result, from its tile. */
  readonly onOpen?: (job: Job) => void;
  readonly className?: string;
}) {
  const jobs = useJobs(queue);
  const [now, setNow] = useState(() => Date.now());
  const [news, setNews] = useState({ id: 0, text: "" });
  const states = useRef(new Map<string, JobState>());
  const active = jobs.some(isActive);

  // The time spent moves on every second while a job is in progress.
  useEffect(() => {
    if (!active) return;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [active]);

  // A job that ends is told once; the jobs found ended at the start are not.
  useEffect(() => {
    const known = states.current;
    const ended = jobs.filter(
      (job) => known.has(job.id) && known.get(job.id) !== job.snapshot.state && isTerminal(job.snapshot.state),
    );
    states.current = new Map(jobs.map((job) => [job.id, job.snapshot.state]));
    const last = ended[ended.length - 1];
    if (last !== undefined)
      setNews((previous) => ({
        id: previous.id + 1,
        text: labels.ended(labels.kinds[last.kind], labels.states[last.snapshot.state]),
      }));
  }, [jobs, labels]);

  return (
    <div className={cn("grid gap-2", className)}>
      {jobs.length === 0 ? (
        <p className="rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">{labels.empty}</p>
      ) : (
        <ul aria-label={labels.list} className="grid gap-2">
          {jobs.map((job) => (
            <Row
              key={job.id}
              job={job}
              now={now}
              queue={queue}
              labels={labels}
              {...(onOpen === undefined ? {} : { onOpen })}
            />
          ))}
        </ul>
      )}
      <div aria-live="polite" className="sr-only">
        {news.text !== "" && <span key={news.id}>{news.text}</span>}
      </div>
    </div>
  );
}

export { GenerationQueue };
