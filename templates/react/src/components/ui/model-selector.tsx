// Two controls side by side: one picks the model, in a list that a field
// filters and that groups the models by provider under their marks; the
// other picks how hard the model thinks. After the Model Selector of
// shadcn/ui (MIT) and of assistant-ui (MIT), on Base UI's combobox.
import { Combobox } from "@base-ui/react/combobox";
import { cn } from "cn";
import { CheckIcon, ChevronDownIcon, SearchIcon } from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "./dropdown-menu.tsx";
import { findProvider } from "./lib/providers.ts";
import { ProviderIcon } from "./provider-icon.tsx";

interface ModelOption {
  readonly id: string;
  readonly label: string;
  /** The provider's id in `lib/providers.ts`; the models are grouped by it. */
  readonly provider: string;
  /** A few words under the name: what the model is good at. */
  readonly description?: string;
  /** A short tag at the end of the line: "Nouveau", "200 k". */
  readonly tag?: string;
}

interface EffortOption {
  readonly id: string;
  readonly label: string;
}

interface ModelSelectorLabels {
  /** What the first control chooses: "Model". */
  readonly model: string;
  /** The filter field: "Search for a model". */
  readonly search: string;
  /** When the filter finds nothing: "No model matches.". */
  readonly empty: string;
  /** What the second control chooses: "Reasoning effort". */
  readonly effort: string;
}

interface ModelGroup {
  readonly value: string;
  readonly provider: string;
  readonly items: ReadonlyArray<ModelOption>;
}

const providerName = (id: string): string => findProvider(id)?.name ?? id;

// The models by provider, each provider where its first model stands.
function groupModels(models: ReadonlyArray<ModelOption>): ReadonlyArray<ModelGroup> {
  const groups = new Map<string, Array<ModelOption>>();
  for (const model of models) {
    const group = groups.get(model.provider);
    if (group === undefined) groups.set(model.provider, [model]);
    else group.push(model);
  }
  return [...groups].map(([provider, items]) => ({ value: providerName(provider), provider, items }));
}

const fold = (text: string): string =>
  text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

// A model is found by its name, by its provider's or by its description.
const matches = (model: ModelOption, query: string): boolean => {
  const words = fold(query).split(/\s+/).filter(Boolean);
  const text = fold(`${model.label} ${providerName(model.provider)} ${model.description ?? ""}`);
  return words.every((word) => text.includes(word));
};

const TRIGGER =
  "flex h-7 items-center gap-1.5 rounded-md px-2 text-[0.8rem] font-medium outline-none select-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 data-popup-open:bg-muted disabled:pointer-events-none disabled:opacity-50";

function ModelSelector({
  models,
  value,
  onValueChange,
  efforts,
  effort,
  onEffortChange,
  disabled = false,
  labels,
  className,
}: {
  readonly models: ReadonlyArray<ModelOption>;
  /** The id of the model in use. */
  readonly value: string;
  readonly onValueChange: (id: string) => void;
  /** The levels of the second control; without them, the model alone. */
  readonly efforts?: ReadonlyArray<EffortOption>;
  readonly effort?: string;
  readonly onEffortChange?: (id: string) => void;
  readonly disabled?: boolean;
  readonly labels: ModelSelectorLabels;
  readonly className?: string;
}) {
  const groups = groupModels(models);
  const current = models.find((model) => model.id === value) ?? null;
  const currentEffort = efforts?.find((item) => item.id === effort);
  return (
    <div data-slot="model-selector" className={cn("inline-flex max-w-full items-center gap-0.5", className)}>
      <Combobox.Root
        items={groups}
        value={current}
        onValueChange={(model: ModelOption | null) => {
          if (model !== null) onValueChange(model.id);
        }}
        itemToStringLabel={(model: ModelOption) => model.label}
        itemToStringValue={(model: ModelOption) => model.id}
        isItemEqualToValue={(a: ModelOption, b: ModelOption) => a.id === b.id}
        filter={(model: ModelOption, query: string) => matches(model, query)}
        autoHighlight
        disabled={disabled}
      >
        <Combobox.Trigger
          data-slot="model-selector-trigger"
          aria-label={current === null ? labels.model : `${labels.model}, ${current.label}`}
          className={cn(TRIGGER, "min-w-0")}
        >
          {current !== null && <ProviderIcon provider={current.provider} size={14} />}
          <span className="min-w-0 truncate">{current === null ? labels.model : current.label}</span>
          <ChevronDownIcon aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
        </Combobox.Trigger>
        <Combobox.Portal>
          <Combobox.Positioner align="start" sideOffset={6} className="isolate z-50 outline-none">
            <Combobox.Popup
              data-slot="model-selector-content"
              aria-label={labels.model}
              className="flex max-h-[min(24rem,var(--available-height))] w-72 max-w-(--available-width) origin-(--transform-origin) flex-col overflow-hidden rounded-lg bg-popover text-sm text-popover-foreground shadow-md ring-1 ring-foreground/10 duration-100 outline-none data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95"
            >
              <div className="flex items-center gap-2 border-b px-2.5">
                <SearchIcon aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
                <Combobox.Input
                  aria-label={labels.search}
                  placeholder={labels.search}
                  className="h-9 min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground"
                />
              </div>
              <Combobox.Empty className="px-3 py-5 text-center text-muted-foreground empty:hidden">
                {labels.empty}
              </Combobox.Empty>
              <Combobox.List className="min-h-0 flex-1 scroll-py-1 overflow-y-auto overscroll-contain p-1 outline-none empty:hidden">
                {(group: ModelGroup) => (
                  <Combobox.Group key={group.provider} items={group.items} className="pb-1 last:pb-0">
                    <Combobox.GroupLabel className="flex items-center gap-1.5 px-2 pt-1.5 pb-1 text-xs font-medium text-muted-foreground select-none">
                      <ProviderIcon provider={group.provider} size={12} />
                      {group.value}
                    </Combobox.GroupLabel>
                    <Combobox.Collection>
                      {(model: ModelOption) => (
                        <Combobox.Item
                          key={model.id}
                          value={model}
                          data-slot="model-selector-item"
                          className="grid cursor-default grid-cols-[minmax(0,1fr)_auto_1rem] items-center gap-2 rounded-md px-2 py-1.5 outline-none select-none data-highlighted:bg-accent data-highlighted:text-accent-foreground"
                        >
                          <span className="grid grid-cols-[minmax(0,1fr)]">
                            <span className="truncate font-medium">{model.label}</span>
                            {model.description !== undefined && (
                              <span className="truncate text-xs text-muted-foreground">
                                {model.description}
                              </span>
                            )}
                          </span>
                          <span className="text-[0.7rem] text-muted-foreground tabular-nums">{model.tag}</span>
                          <Combobox.ItemIndicator className="flex items-center justify-center">
                            <CheckIcon aria-hidden className="size-3.5" />
                          </Combobox.ItemIndicator>
                        </Combobox.Item>
                      )}
                    </Combobox.Collection>
                  </Combobox.Group>
                )}
              </Combobox.List>
            </Combobox.Popup>
          </Combobox.Positioner>
        </Combobox.Portal>
      </Combobox.Root>
      {efforts !== undefined && efforts.length > 0 && (
        <DropdownMenu>
          <DropdownMenuTrigger
            data-slot="model-selector-effort"
            disabled={disabled}
            aria-label={
              currentEffort === undefined ? labels.effort : `${labels.effort}, ${currentEffort.label}`
            }
            className={cn(TRIGGER, "shrink-0 text-muted-foreground")}
          >
            {currentEffort?.label ?? labels.effort}
            <ChevronDownIcon aria-hidden className="size-3.5" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-44">
            <DropdownMenuGroup>
              <DropdownMenuLabel>{labels.effort}</DropdownMenuLabel>
              <DropdownMenuRadioGroup
                value={effort ?? ""}
                onValueChange={(id: string) => onEffortChange?.(id)}
              >
                {efforts.map((item) => (
                  <DropdownMenuRadioItem key={item.id} value={item.id} closeOnClick>
                    {item.label}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  );
}

export { type EffortOption, type ModelOption, ModelSelector, type ModelSelectorLabels };
