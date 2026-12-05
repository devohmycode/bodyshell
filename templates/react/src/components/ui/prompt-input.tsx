// Where a prompt is written: a field that grows with its text, a menu to
// add something, a choice of model, and a send button that becomes a stop
// button while an answer is on its way. Enter sends, Shift+Enter breaks the
// line. After the Prompt Input of beUI (MIT), on this folder's menu.
import { cn } from "cn";
import { ArrowUpIcon, ChevronDownIcon, PlusIcon, SquareIcon } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";

import { Button } from "./button.tsx";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "./dropdown-menu.tsx";

interface PromptModel {
  readonly value: string;
  readonly label: string;
  /** A second, quiet line in the menu: what the model is good at. */
  readonly description?: string;
}

interface PromptAction {
  readonly value: string;
  readonly label: string;
  readonly icon?: React.ReactNode;
}

interface PromptInputLabels {
  /** Names the field for a screen reader. */
  readonly input: string;
  readonly add: string;
  readonly model: string;
  readonly send: string;
  readonly stop: string;
}

const LINE = 24;

function PromptInput({
  value,
  defaultValue = "",
  onValueChange,
  onSubmit,
  loading = false,
  onStop,
  models = [],
  model,
  defaultModel,
  onModelChange,
  actions = [],
  onAction,
  toolbar,
  placeholder,
  disabled = false,
  minRows = 2,
  maxRows = 8,
  labels,
  className,
}: {
  /** The text, where the parent holds it. */
  readonly value?: string;
  readonly defaultValue?: string;
  readonly onValueChange?: (value: string) => void;
  /** The trimmed text and the chosen model, on Enter or the send button. */
  readonly onSubmit?: (value: string, model: string | undefined) => void;
  /** An answer is on its way: send becomes stop, and nothing is sent. */
  readonly loading?: boolean;
  readonly onStop?: () => void;
  /** The models of the menu; without any, there is no menu. */
  readonly models?: ReadonlyArray<PromptModel>;
  readonly model?: string;
  readonly defaultModel?: string;
  readonly onModelChange?: (model: string) => void;
  /** What the add menu offers; without any, there is no menu. */
  readonly actions?: ReadonlyArray<PromptAction>;
  readonly onAction?: (action: string) => void;
  /** More controls, between the add menu and the model. */
  readonly toolbar?: React.ReactNode;
  readonly placeholder?: string;
  readonly disabled?: boolean;
  /** Height of the empty field, in lines, and the height it grows to. */
  readonly minRows?: number;
  readonly maxRows?: number;
  readonly labels: PromptInputLabels;
  readonly className?: string;
}) {
  const [ownValue, setOwnValue] = useState(defaultValue);
  const [ownModel, setOwnModel] = useState(defaultModel ?? models[0]?.value);
  const text = value ?? ownValue;
  const chosen = model ?? ownModel;
  const chosenModel = models.find((entry) => entry.value === chosen);
  const field = useRef<HTMLTextAreaElement>(null);
  const canSend = text.trim() !== "" && !disabled && !loading;

  const change = (next: string) => {
    if (value === undefined) setOwnValue(next);
    onValueChange?.(next);
  };

  const send = () => {
    if (!canSend) return;
    onSubmit?.(text.trim(), chosen);
    change("");
  };

  // The field is as high as its text, between the two bounds: measured again
  // each time the text changes.
  useLayoutEffect(() => {
    const element = field.current;
    if (element === null) return;
    element.style.height = "auto";
    const height = Math.min(Math.max(element.scrollHeight, minRows * LINE), maxRows * LINE);
    element.style.height = `${height}px`;
  }, [text, minRows, maxRows]);

  return (
    <form
      data-slot="prompt-input"
      onSubmit={(event) => {
        event.preventDefault();
        send();
      }}
      // A click on the card, beside its controls, lands in the field.
      onPointerDown={(event) => {
        if (event.target === event.currentTarget) {
          event.preventDefault();
          field.current?.focus();
        }
      }}
      className={cn(
        "grid grid-cols-[minmax(0,1fr)] gap-1 rounded-3xl border bg-card p-2 transition-[border-color,box-shadow] focus-within:border-ring/60 focus-within:ring-3 focus-within:ring-ring/20 dark:bg-input/30",
        disabled && "opacity-60",
        className,
      )}
    >
      <textarea
        ref={field}
        value={text}
        rows={minRows}
        placeholder={placeholder}
        disabled={disabled}
        aria-label={labels.input}
        onChange={(event) => change(event.target.value)}
        onKeyDown={(event) => {
          // Enter also confirms a composition (an accent, a kana): not a send.
          if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
          event.preventDefault();
          send();
        }}
        className="w-full resize-none bg-transparent px-2 pt-1 text-sm leading-6 outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed"
      />
      <div className="flex items-center gap-1">
        {actions.length > 0 && (
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  disabled={disabled}
                  aria-label={labels.add}
                  title={labels.add}
                  className="rounded-full [&_svg]:transition-transform aria-expanded:[&_svg]:rotate-45"
                />
              }
            >
              <PlusIcon />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" side="top" className="min-w-44">
              {actions.map((action) => (
                <DropdownMenuItem key={action.value} onClick={() => onAction?.(action.value)}>
                  {action.icon}
                  {action.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
        {toolbar}
        <div className="ml-auto flex min-w-0 items-center gap-1">
          {models.length > 0 && (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={disabled}
                    // "Model, Claude Sonnet": a comma, which every language reads as a pause.
                    aria-label={`${labels.model}, ${chosenModel?.label ?? ""}`}
                    className="min-w-0 rounded-full text-muted-foreground"
                  />
                }
              >
                <span className="truncate">{chosenModel?.label}</span>
                <ChevronDownIcon data-icon="inline-end" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" side="top" className="min-w-56">
                <DropdownMenuRadioGroup
                  value={chosen}
                  onValueChange={(next: string) => {
                    if (model === undefined) setOwnModel(next);
                    onModelChange?.(next);
                  }}
                >
                  {models.map((entry) => (
                    <DropdownMenuRadioItem key={entry.value} value={entry.value} closeOnClick>
                      <span className="grid">
                        <span>{entry.label}</span>
                        {entry.description !== undefined && (
                          <span className="text-xs text-muted-foreground">{entry.description}</span>
                        )}
                      </span>
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
          {loading ? (
            <Button
              type="button"
              size="icon"
              aria-label={labels.stop}
              title={labels.stop}
              onClick={onStop}
              className="rounded-full duration-150 animate-in zoom-in-75"
            >
              <SquareIcon className="size-3! fill-current" />
            </Button>
          ) : (
            <Button
              type="submit"
              size="icon"
              aria-label={labels.send}
              title={labels.send}
              // Stays focusable while there is nothing to send: it says why by its look.
              aria-disabled={!canSend}
              className={cn(
                "rounded-full duration-150 animate-in zoom-in-75",
                !canSend &&
                  "bg-muted text-muted-foreground shadow-none hover:bg-muted active:translate-y-0",
              )}
            >
              <ArrowUpIcon />
            </Button>
          )}
        </div>
      </div>
    </form>
  );
}

export { PromptInput, type PromptAction, type PromptInputLabels, type PromptModel };
