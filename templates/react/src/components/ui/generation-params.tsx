// The parameters of a generation in compact chips: aspect ratio, resolution,
// duration, number of outputs, seed and frame rate. Each chip opens its
// choices; the aspect ratios are drawn at their proportions, the seed has a
// lock and a die. What the model does not take is greyed, with the reason.
// The settings and the model come from lib/generation.ts.
import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { cn } from "cn";
import { DicesIcon, LockIcon, LockOpenIcon } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "./button.tsx";
import {
  ASPECT_RATIOS,
  COUNTS,
  DURATIONS,
  FRAME_RATES,
  type GenerationModel,
  type GenerationSettings,
  randomSeed,
  RESOLUTIONS,
  resolutionLines,
  type SettingKey,
  takes,
  takesValue,
} from "./lib/generation.ts";
import { NumberField, type NumberFieldLabels } from "./number-field.tsx";
import { Popover, PopoverContent, PopoverTrigger } from "./popover.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip.tsx";

export interface GenerationParamsLabels {
  /** Names the bar. */
  readonly params: string;
  /** The name of each setting. */
  readonly settings: Readonly<Record<SettingKey, string>>;
  /** Says that the model does not take a setting: its name, the model's. */
  readonly untaken: (setting: string, model: string) => string;
  /** Says that the model does not take a value. */
  readonly valueUntaken: (model: string) => string;
  readonly seconds: (seconds: number) => string;
  readonly outputs: (count: number) => string;
  readonly fps: (fps: number) => string;
  /** The seed chip while each request draws a new one. */
  readonly randomSeed: string;
  readonly seed: (seed: number) => string;
  readonly lockSeed: string;
  readonly rollSeed: string;
  readonly number: NumberFieldLabels;
}

/** The settings the bar shows, in order. */
type BarKey = "aspectRatio" | "resolution" | "duration" | "count" | "seed" | "fps";
const BAR: ReadonlyArray<BarKey> = ["aspectRatio", "resolution", "duration", "count", "seed", "fps"];

const CHIP =
  "inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-[0.8rem] font-medium tabular-nums outline-none select-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 data-popup-open:bg-muted";

/** The values of a list, with those a model takes that the list lacks, in order. */
function valuesOf<T extends string | number>(
  standard: ReadonlyArray<T>,
  own: ReadonlyArray<T> | undefined,
  order: (value: T) => number,
): T[] {
  return [...new Set([...standard, ...(own ?? [])])].sort((a, b) => order(a) - order(b));
}

/** A box at the proportions of an aspect ratio, within a square of 20 pixels. */
function Ratio({ ratio }: { readonly ratio: string }) {
  const [width = 1, height = 1] = ratio.split(":").map(Number);
  const scale = 20 / Math.max(width, height);
  return (
    <span aria-hidden className="grid size-5 place-items-center">
      <span
        className="rounded-[2px] border-[1.5px] border-current"
        style={{ width: width * scale, height: height * scale }}
      />
    </span>
  );
}

function Choices<T extends string | number>({
  label,
  values,
  value,
  onValueChange,
  allowed,
  untaken,
  render,
  grid = false,
}: {
  readonly label: string;
  readonly values: ReadonlyArray<T>;
  readonly value: T;
  readonly onValueChange: (value: T) => void;
  readonly allowed: (value: T) => boolean;
  readonly untaken: string;
  readonly render: (value: T) => ReactNode;
  readonly grid?: boolean;
}) {
  return (
    <RadioGroup
      aria-label={label}
      value={String(value)}
      onValueChange={(next) => {
        const found = values.find((item) => String(item) === String(next));
        if (found !== undefined) onValueChange(found);
      }}
      className={cn("gap-1", grid ? "grid grid-cols-3" : "flex flex-wrap")}
    >
      {values.map((item) => {
        const ok = allowed(item);
        return (
          <Radio.Root
            key={String(item)}
            value={String(item)}
            disabled={!ok}
            title={ok ? undefined : untaken}
            className={cn(
              "flex items-center justify-center gap-1.5 rounded-md border px-2 py-1.5 text-[0.8rem] tabular-nums outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50",
              "data-checked:border-primary data-checked:bg-primary/10 data-checked:text-foreground",
              "data-disabled:cursor-not-allowed data-disabled:opacity-40 data-disabled:hover:bg-transparent",
              grid && "flex-col",
            )}
          >
            {render(item)}
          </Radio.Root>
        );
      })}
    </RadioGroup>
  );
}

function GenerationParams({
  model,
  settings,
  onChange,
  labels,
  disabled = false,
  className,
}: {
  readonly model: GenerationModel;
  readonly settings: GenerationSettings;
  /** The settings changed: only what changed. */
  readonly onChange: (change: Partial<GenerationSettings>) => void;
  readonly labels: GenerationParamsLabels;
  readonly disabled?: boolean;
  readonly className?: string;
}) {
  const valueUntaken = labels.valueUntaken(model.label);
  const chipText: Readonly<Record<BarKey, string>> = {
    aspectRatio: settings.aspectRatio,
    resolution: settings.resolution,
    duration: labels.seconds(settings.duration),
    count: labels.outputs(settings.count),
    seed: settings.seed === null ? labels.randomSeed : labels.seed(settings.seed),
    fps: labels.fps(settings.fps),
  };

  const panel = (key: BarKey): ReactNode => {
    const name = labels.settings[key];
    switch (key) {
      case "aspectRatio":
        return (
          <Choices
            label={name}
            grid
            values={valuesOf(ASPECT_RATIOS, model.aspectRatios, (ratio) => {
              const [width = 1, height = 1] = ratio.split(":").map(Number);
              return -width / height;
            })}
            value={settings.aspectRatio}
            onValueChange={(aspectRatio) => onChange({ aspectRatio })}
            allowed={(ratio) => takesValue(model, "aspectRatio", ratio)}
            untaken={valueUntaken}
            render={(ratio) => (
              <>
                <Ratio ratio={ratio} />
                {ratio}
              </>
            )}
          />
        );
      case "resolution":
        return (
          <Choices
            label={name}
            values={valuesOf(RESOLUTIONS, model.resolutions, resolutionLines)}
            value={settings.resolution}
            onValueChange={(resolution) => onChange({ resolution })}
            allowed={(resolution) => takesValue(model, "resolution", resolution)}
            untaken={valueUntaken}
            render={(resolution) => resolution}
          />
        );
      case "duration":
        return (
          <Choices
            label={name}
            values={valuesOf(DURATIONS, model.durations, (seconds) => seconds)}
            value={settings.duration}
            onValueChange={(duration) => onChange({ duration })}
            allowed={(seconds) => takesValue(model, "duration", seconds)}
            untaken={valueUntaken}
            render={labels.seconds}
          />
        );
      case "count":
        return (
          <Choices
            label={name}
            values={COUNTS}
            value={settings.count}
            onValueChange={(count) => onChange({ count })}
            allowed={(count) => takesValue(model, "count", count)}
            untaken={valueUntaken}
            render={(count) => count}
          />
        );
      case "fps":
        return (
          <Choices
            label={name}
            values={valuesOf(FRAME_RATES, model.frameRates, (fps) => fps)}
            value={settings.fps}
            onValueChange={(fps) => onChange({ fps })}
            allowed={(fps) => takesValue(model, "fps", fps)}
            untaken={valueUntaken}
            render={labels.fps}
          />
        );
      case "seed":
        return (
          <div className="grid gap-2">
            <NumberField
              label={name}
              value={settings.seed}
              onValueChange={(seed) => onChange({ seed: seed === null ? null : Math.max(0, Math.round(seed)) })}
              min={0}
              max={2_147_483_647}
              step={1}
              format={{ useGrouping: false }}
              {...(settings.seed === null ? { hint: labels.randomSeed } : {})}
              labels={labels.number}
            />
            <div className="flex gap-1">
              <Button
                variant="outline"
                size="sm"
                aria-pressed={settings.seed !== null}
                onClick={() => onChange({ seed: settings.seed === null ? randomSeed() : null })}
              >
                {settings.seed === null ? (
                  <LockOpenIcon data-icon="inline-start" />
                ) : (
                  <LockIcon data-icon="inline-start" />
                )}
                {labels.lockSeed}
              </Button>
              <Button variant="outline" size="sm" onClick={() => onChange({ seed: randomSeed() })}>
                <DicesIcon data-icon="inline-start" />
                {labels.rollSeed}
              </Button>
            </div>
          </div>
        );
    }
  };

  return (
    <div
      role="group"
      aria-label={labels.params}
      data-slot="generation-params"
      className={cn("flex flex-wrap items-center gap-1", className)}
    >
      {BAR.map((key) => {
        const name = labels.settings[key];
        if (!takes(model, key)) {
          const reason = labels.untaken(name, model.label);
          return (
            <Tooltip key={key}>
              <TooltipTrigger
                render={<button type="button" aria-disabled="true" aria-label={`${name}: ${reason}`} />}
                className={cn(
                  CHIP,
                  "cursor-not-allowed border-dashed text-muted-foreground opacity-60 hover:bg-transparent",
                )}
              >
                {chipText[key]}
              </TooltipTrigger>
              <TooltipContent>{reason}</TooltipContent>
            </Tooltip>
          );
        }
        return (
          <Popover key={key}>
            <PopoverTrigger disabled={disabled} aria-label={`${name}: ${chipText[key]}`} className={CHIP}>
              {key === "aspectRatio" && <Ratio ratio={settings.aspectRatio} />}
              {chipText[key]}
            </PopoverTrigger>
            <PopoverContent align="start" className="w-64">
              <p className="text-xs font-medium text-muted-foreground">{name}</p>
              {panel(key)}
            </PopoverContent>
          </Popover>
        );
      })}
    </div>
  );
}

export { GenerationParams };
