// The bar that asks for a generation: the prompt, the mode, the model, the
// parameters and the Generate button with the cost before sending. It says
// why Generate is unavailable (empty or too long a prompt, a model that cannot
// be chosen, a balance too low), shows a refusal by moderation with the prompt
// kept, and can improve the prompt, to accept or undo. Changing the model
// adjusts the settings it takes and greys the others (lib/generation.ts).
import { cn } from "cn";
import { ShieldAlertIcon, SparklesIcon, Undo2Icon, WandSparklesIcon } from "lucide-react";
import { type ReactNode, useId, useLayoutEffect, useRef, useState } from "react";

import { Button } from "./button.tsx";
import { GenerationParams, type GenerationParamsLabels } from "./generation-params.tsx";
import type { GenerationRequest } from "./lib/jobs.ts";
import {
  chooseMode,
  type ComposerIssue,
  composerIssue,
  estimateCost,
  fitSettings,
  type GenerationMode,
  type GenerationModel,
  type GenerationSettings,
  modesOf,
  toRequest,
} from "./lib/generation.ts";
import { ModelPicker, type ModelPickerLabels } from "./model-picker.tsx";
import { SegmentedControl } from "./segmented-control.tsx";
import { Spinner } from "./spinner.tsx";

export interface GenerationComposerLabels {
  /** Names the field. */
  readonly prompt: string;
  readonly placeholder: string;
  /** Names the choice of mode. */
  readonly mode: string;
  readonly generate: string;
  /** The cost on the button, from its total, its rate, the seconds it counts and the outputs: "96 credits (12 × 8 s)". */
  readonly cost: (amount: number, unit: string, rate: number, seconds: number | null, count: number) => string;
  /** Why Generate is unavailable. */
  readonly issues: Readonly<Record<ComposerIssue, string>>;
  /** The length of the prompt, and the most the model takes. */
  readonly length: (count: number, max: number) => string;
  readonly improve: string;
  readonly improving: string;
  readonly before: string;
  readonly after: string;
  readonly accept: string;
  readonly discard: string;
  readonly undo: string;
  /** Titles a refusal by moderation. */
  readonly blocked: string;
  /** Says the settings a change of model adjusted. */
  readonly adjusted: (settings: string) => string;
  /** Says that Ctrl and Enter generate. */
  readonly shortcut: string;
}

const LINE = 24;

function GenerationComposer({
  models,
  settings,
  onSettingsChange,
  onGenerate,
  onImprove,
  blocked = null,
  balance = null,
  busy = false,
  labels,
  modelLabels,
  paramLabels,
  children,
  className,
}: {
  readonly models: ReadonlyArray<GenerationModel>;
  readonly settings: GenerationSettings;
  readonly onSettingsChange: (settings: GenerationSettings) => void;
  /** The request to send, with the model that makes it: its `adapter` names the queue's adapter. */
  readonly onGenerate: (request: GenerationRequest, model: GenerationModel) => void;
  /** Rewrites a prompt, such as through a language model; without it, no Improve button. */
  readonly onImprove?: (prompt: string) => Promise<string>;
  /** Why moderation refused the last request; the prompt stays to be edited. */
  readonly blocked?: string | null;
  /** What the user has left to spend; Generate waits when the cost is higher. */
  readonly balance?: { readonly amount: number; readonly unit: string } | null;
  /** A request is being sent: Generate waits. */
  readonly busy?: boolean;
  readonly labels: GenerationComposerLabels;
  readonly modelLabels: ModelPickerLabels;
  readonly paramLabels: GenerationParamsLabels;
  /** What goes with the prompt, between it and the bar: the reference slots. */
  readonly children?: ReactNode;
  readonly className?: string;
}) {
  const field = useRef<HTMLTextAreaElement>(null);
  const hint = useId();
  const [improving, setImproving] = useState(false);
  const [proposal, setProposal] = useState<{ readonly before: string; readonly after: string } | null>(null);
  const [undo, setUndo] = useState<{ readonly before: string; readonly after: string } | null>(null);
  const [news, setNews] = useState({ id: 0, text: "" });
  const model = models.find((candidate) => candidate.id === settings.modelId);
  const modes = modesOf(models);
  const issue = composerIssue(settings, model, balance);
  const cost = model === undefined ? null : estimateCost(model, settings);
  const max = model?.maxPromptLength;

  // The field is as high as its text, from two lines to ten.
  useLayoutEffect(() => {
    const element = field.current;
    if (element === null) return;
    element.style.height = "auto";
    element.style.height = `${Math.min(Math.max(element.scrollHeight, 2 * LINE), 10 * LINE)}px`;
  }, [settings.prompt]);

  const change = (next: Partial<GenerationSettings>) => onSettingsChange({ ...settings, ...next });

  const pickModel = (id: string) => {
    const next = models.find((candidate) => candidate.id === id);
    if (next === undefined) return;
    const fitted = fitSettings(settings, next);
    onSettingsChange(fitted.settings);
    const adjusted = fitted.changed.filter((key) => key !== "model" && key !== "mode");
    if (adjusted.length > 0) {
      setNews((last) => ({
        id: last.id + 1,
        text: labels.adjusted(adjusted.map((key) => paramLabels.settings[key]).join(", ")),
      }));
    }
  };

  const generate = () => {
    if (issue !== null || busy || model === undefined) return;
    onGenerate(toRequest(settings, model), model);
  };

  const improve = async () => {
    if (onImprove === undefined || settings.prompt.trim() === "") return;
    setImproving(true);
    try {
      const after = await onImprove(settings.prompt);
      setProposal({ before: settings.prompt, after });
    } finally {
      setImproving(false);
    }
  };

  return (
    <div
      data-slot="generation-composer"
      className={cn(
        "grid gap-2 rounded-xl border border-input bg-card p-2.5 text-card-foreground shadow-xs focus-within:ring-3 focus-within:ring-ring/30",
        className,
      )}
    >
      {modes.length > 1 && (
        <SegmentedControl
          label={labels.mode}
          value={settings.mode}
          onValueChange={(mode) => onSettingsChange(chooseMode(settings, models, mode as GenerationMode))}
          options={modes.map((mode) => ({ value: mode, label: modelLabels.modes[mode] }))}
          className="max-w-full overflow-x-auto [&>*]:shrink-0 [&>*]:whitespace-nowrap"
        />
      )}
      <textarea
        ref={field}
        aria-label={labels.prompt}
        aria-describedby={hint}
        aria-invalid={issue === "too-long" || undefined}
        placeholder={labels.placeholder}
        value={settings.prompt}
        onChange={(event) => {
          change({ prompt: event.target.value });
          setUndo(null);
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
            event.preventDefault();
            generate();
          }
        }}
        className="w-full resize-none bg-transparent px-1 text-sm leading-6 outline-none placeholder:text-muted-foreground"
      />
      {proposal !== null && (
        <div className="grid gap-1.5 rounded-lg border bg-muted/50 p-2 text-sm">
          <p className="text-xs text-muted-foreground">{labels.before}</p>
          <p className="text-muted-foreground line-through decoration-muted-foreground/50">{proposal.before}</p>
          <p className="text-xs text-muted-foreground">{labels.after}</p>
          <p>{proposal.after}</p>
          <div className="flex gap-1">
            <Button
              size="xs"
              onClick={() => {
                change({ prompt: proposal.after });
                setUndo(proposal);
                setProposal(null);
              }}
            >
              {labels.accept}
            </Button>
            <Button size="xs" variant="ghost" onClick={() => setProposal(null)}>
              {labels.discard}
            </Button>
          </div>
        </div>
      )}
      {children}
      {blocked !== null && (
        <div role="alert" className="flex items-start gap-2 rounded-lg bg-warning/10 p-2 text-sm">
          <ShieldAlertIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
          <p>
            <span className="font-medium">{labels.blocked}</span> {blocked}
          </p>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-1">
        <ModelPicker
          models={models}
          value={settings.modelId}
          onValueChange={pickModel}
          mode={settings.mode}
          labels={modelLabels}
        />
        {model !== undefined && (
          <GenerationParams model={model} settings={settings} onChange={change} labels={paramLabels} />
        )}
        <span className="flex-1" />
        {onImprove !== undefined &&
          (undo !== null ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                change({ prompt: undo.before });
                setUndo(null);
              }}
            >
              <Undo2Icon data-icon="inline-start" />
              {labels.undo}
            </Button>
          ) : (
            <Button
              variant="ghost"
              size="sm"
              disabled={improving || settings.prompt.trim() === ""}
              onClick={() => void improve()}
            >
              {improving ? (
                <Spinner labels={{ loading: labels.improving }} />
              ) : (
                <WandSparklesIcon data-icon="inline-start" />
              )}
              {labels.improve}
            </Button>
          ))}
        <Button size="sm" disabled={issue !== null || busy} aria-describedby={hint} onClick={generate}>
          <SparklesIcon data-icon="inline-start" />
          {labels.generate}
          {cost !== null && (
            <span className="font-normal opacity-80 tabular-nums">
              · {labels.cost(cost.amount, cost.unit, cost.rate, cost.seconds, cost.count)}
            </span>
          )}
        </Button>
      </div>
      <p
        id={hint}
        className={cn(
          "flex flex-wrap gap-x-3 px-1 text-xs text-muted-foreground",
          issue !== null && issue !== "empty" && "text-destructive",
        )}
      >
        <span>{issue === null || issue === "empty" ? labels.shortcut : labels.issues[issue]}</span>
        {max !== undefined && settings.prompt.length > max * 0.8 && (
          <span className="tabular-nums">{labels.length(settings.prompt.length, max)}</span>
        )}
      </p>
      <div aria-live="polite" className="sr-only">
        {news.text !== "" && <span key={news.id}>{news.text}</span>}
      </div>
    </div>
  );
}

export { GenerationComposer };
