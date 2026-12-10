// The generation models of a catalogue, with what each one makes and its
// price: the modes, the longest output, the highest resolution. A deprecated
// model is marked; an unavailable one, or one that needs a paid plan, cannot
// be chosen. Only the models of a mode are listed when one is given. The
// catalogue comes from lib/generation.ts.
import { cn } from "cn";
import { ChevronDownIcon } from "lucide-react";

import { Badge } from "./badge.tsx";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "./dropdown-menu.tsx";
import {
  type GenerationMode,
  type GenerationModel,
  highest,
  isChoosable,
  longest,
  type ModelPricing,
  type ModelStatus,
} from "./lib/generation.ts";

export interface ModelPickerLabels {
  /** Names the menu. */
  readonly model: string;
  readonly modes: Readonly<Record<GenerationMode, string>>;
  readonly status: Readonly<Record<Exclude<ModelStatus, "available">, string>>;
  /** The longest output: "up to 8 s". */
  readonly upTo: (seconds: number) => string;
  /** The price: "12 credits a second", "1 credit an output". */
  readonly price: (amount: number, unit: string, per: ModelPricing["per"]) => string;
}

const BADGES: Readonly<Record<Exclude<ModelStatus, "available">, "warning" | "outline" | "secondary">> = {
  deprecated: "warning",
  unavailable: "outline",
  paid: "secondary",
};

/** What a model makes and up to where, in one line. */
function abilities(model: GenerationModel, labels: ModelPickerLabels): string {
  const seconds = longest(model);
  const resolution = highest(model);
  return [
    model.modes.map((mode) => labels.modes[mode]).join(", "),
    seconds === null ? null : labels.upTo(seconds),
    resolution,
  ]
    .filter((part): part is string => part !== null)
    .join(" · ");
}

function ModelPicker({
  models,
  value,
  onValueChange,
  mode,
  labels,
  disabled = false,
  className,
}: {
  readonly models: ReadonlyArray<GenerationModel>;
  /** The id of the model in use. */
  readonly value: string;
  readonly onValueChange: (id: string) => void;
  /** Lists only the models of this mode. */
  readonly mode?: GenerationMode;
  readonly labels: ModelPickerLabels;
  readonly disabled?: boolean;
  readonly className?: string;
}) {
  const listed = mode === undefined ? models : models.filter((model) => model.modes.includes(mode));
  const current = models.find((model) => model.id === value);
  const price = (model: GenerationModel) =>
    model.pricing === undefined ? null : labels.price(model.pricing.amount, model.pricing.unit, model.pricing.per);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        disabled={disabled}
        data-slot="model-picker"
        aria-label={current === undefined ? labels.model : `${labels.model}, ${current.label}`}
        className={cn(
          "inline-flex h-7 max-w-full min-w-0 items-center gap-1.5 rounded-md px-2 text-[0.8rem] font-medium outline-none select-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50 data-popup-open:bg-muted",
          className,
        )}
      >
        <span className="min-w-0 truncate">{current?.label ?? labels.model}</span>
        {current?.status === "deprecated" && <span className="size-1.5 shrink-0 rounded-full bg-warning" aria-hidden />}
        <ChevronDownIcon aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-80">
        <DropdownMenuGroup>
          <DropdownMenuLabel>{mode === undefined ? labels.model : labels.modes[mode]}</DropdownMenuLabel>
          <DropdownMenuRadioGroup value={value} onValueChange={(id: string) => onValueChange(id)}>
            {listed.map((model) => {
              const status = model.status ?? "available";
              const cost = price(model);
              return (
                <DropdownMenuRadioItem
                  key={model.id}
                  value={model.id}
                  disabled={!isChoosable(model)}
                  closeOnClick
                  className="items-start py-1.5"
                >
                  <span className="grid min-w-0 flex-1 gap-0.5">
                    <span className="flex min-w-0 items-center gap-1.5">
                      <span className="truncate font-medium">{model.label}</span>
                      <span className="truncate text-xs text-muted-foreground">{model.provider}</span>
                      {status !== "available" && (
                        <Badge variant={BADGES[status]} className="ml-auto">
                          {labels.status[status]}
                        </Badge>
                      )}
                    </span>
                    {model.description !== undefined && (
                      <span className="truncate text-xs text-muted-foreground">{model.description}</span>
                    )}
                    <span className="truncate text-xs text-muted-foreground tabular-nums">
                      {abilities(model, labels)}
                      {cost === null ? "" : ` · ${cost}`}
                    </span>
                  </span>
                </DropdownMenuRadioItem>
              );
            })}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export { ModelPicker };
