// The cited passages belong to the answer. Removing files only affects the next message.
import { type ComponentProps, useId, useRef, useState } from "react";
import { Attachments, type AttachmentsLabels } from "./attachments.tsx";
import { ContextMeter } from "./context-meter.tsx";

interface AnswerCitation {
  readonly id: string;
  readonly claim: string;
  readonly file: string;
  readonly line: number;
  readonly excerpt: string;
}

interface ContextFile {
  readonly id: string;
  readonly name: string;
  readonly tokens: number | null;
}

interface AnswerContextProps {
  readonly model: string | null;
  readonly limit: number | null;
  /** Reported by the model for the completed answer. */
  readonly measured: number | null;
  readonly citations: readonly AnswerCitation[];
  /** The next message without files. Null means no estimate. */
  readonly historyEstimate: number | null;
  readonly attachments: readonly ContextFile[];
  readonly onRemove: (id: string) => void;
  readonly labels: {
    readonly model: string;
    readonly measured: string;
    readonly estimate: string;
    readonly history: string;
    readonly unavailable: string;
    readonly citation: (index: number, file: string, line: number) => string;
    readonly tokens: (count: number) => string;
    readonly attachments: AttachmentsLabels;
    readonly meter: ComponentProps<typeof ContextMeter>["labels"];
  };
}

function known(value: number | null): value is number {
  return value !== null && Number.isSafeInteger(value) && value >= 0;
}

function AnswerContext({
  model,
  limit,
  measured,
  citations,
  historyEstimate,
  attachments,
  onRemove,
  labels,
}: AnswerContextProps) {
  const uid = useId();
  const [picked, setPicked] = useState<string>();
  const estimate = useRef<HTMLParagraphElement>(null);
  const format = (count: number | null) => (known(count) ? labels.tokens(count) : labels.unavailable);
  const segments = [
    { key: "history", label: labels.history, tokens: historyEstimate },
    ...attachments.map(({ id, name, tokens }) => ({ key: "file-" + id, label: name, tokens })),
  ];
  const valid = segments.filter((part): part is typeof part & { tokens: number } => known(part.tokens));
  const total = valid.length === segments.length ? valid.reduce((sum, part) => sum + part.tokens, 0) : null;

  return (
    <div data-slot="answer-context" className="grid gap-4 text-sm">
      <dl className="flex flex-wrap gap-x-8 gap-y-2">
        <div>
          <dt className="text-muted-foreground">{labels.model}</dt>
          <dd className="font-medium">{model || labels.unavailable}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">{labels.measured}</dt>
          <dd className="font-medium tabular-nums">{format(measured)}</dd>
        </div>
      </dl>
      <div className="grid gap-2">
        {citations.map((source, i) => (
          <div key={source.id}>
            <p className="leading-6">
              {source.claim}{" "}
              <button
                type="button"
                className="inline-flex min-h-6 min-w-6 items-center justify-center rounded-full bg-muted px-1 text-xs font-medium hover:bg-primary/15 aria-expanded:bg-primary aria-expanded:text-primary-foreground"
                aria-label={labels.citation(i + 1, source.file, source.line)}
                aria-controls={uid + "-" + i}
                aria-expanded={picked === source.id}
                onClick={() => setPicked(picked === source.id ? undefined : source.id)}
              >
                {i + 1}
              </button>
            </p>
            <figure
              hidden={picked !== source.id}
              id={uid + "-" + i}
              className="mt-2 border-l-2 border-primary bg-muted px-3 py-2 wrap-anywhere"
            >
              <figcaption className="mb-1 font-mono text-xs text-muted-foreground">
                {source.file}#{source.line}
              </figcaption>
              <blockquote>{source.excerpt}</blockquote>
            </figure>
          </div>
        ))}
      </div>
      <div className="grid gap-2 border-t pt-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p role="status" tabIndex={-1} ref={estimate} className="tabular-nums">
            <span className="text-muted-foreground">{labels.estimate}</span>{" "}
            <strong className="whitespace-nowrap">{format(total)}</strong>
          </p>
          {known(total) && known(limit) && limit > 0 && (
            <ContextMeter segments={valid} limit={limit} labels={labels.meter} />
          )}
        </div>
        <Attachments
          variant="list"
          labels={labels.attachments}
          items={attachments.map(({ id, name, tokens }) => ({ id, name, size: format(tokens) }))}
          onRemove={(id) => {
            estimate.current?.focus({ preventScroll: true });
            onRemove(id);
          }}
        />
      </div>
    </div>
  );
}

export { AnswerContext, type AnswerContextProps, type AnswerCitation, type ContextFile };
