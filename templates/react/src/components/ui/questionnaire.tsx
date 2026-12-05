// The agent stops to ask: a question, a few answers to pick from, and
// room for another answer in the reader's words. Once answered, the card
// folds to a receipt of the question and the choice. After the
// Questionnaire of shadcn/ui (MIT) and the Option list of assistant-ui
// (MIT).
import { cn } from "cn";
import { CircleCheckIcon, MessageCircleQuestionIcon } from "lucide-react";
import { useId, useState } from "react";

import { Button } from "./button.tsx";

interface QuestionOption {
  readonly value: string;
  readonly label: string;
  /** A line under the label: what picking it leads to. */
  readonly description?: string;
}

interface QuestionnaireLabels {
  readonly submit: string;
  readonly skip: string;
  /** The free answer's field: "Another answer". */
  readonly other: string;
  /** Said before the receipt's answer: "Answer:". */
  readonly answered: string;
}

function Questionnaire({
  question,
  description,
  options,
  multiple = false,
  allowOther = false,
  answer,
  onSubmit,
  onSkip,
  labels,
  className,
}: {
  readonly question: string;
  readonly description?: string;
  readonly options: ReadonlyArray<QuestionOption>;
  /** Several answers can be picked. */
  readonly multiple?: boolean;
  /** Adds a field for an answer that is not in the list. */
  readonly allowOther?: boolean;
  /** The answer given, in words; with it, the card is a receipt. */
  readonly answer?: string;
  /** Called with the values picked and the free answer, if any. */
  readonly onSubmit: (values: ReadonlyArray<string>, other: string | undefined) => void;
  /** Without it, no button to leave the question unanswered. */
  readonly onSkip?: () => void;
  readonly labels: QuestionnaireLabels;
  readonly className?: string;
}) {
  const name = useId();
  const [picked, setPicked] = useState<ReadonlyArray<string>>([]);
  const [other, setOther] = useState("");

  if (answer !== undefined) {
    return (
      <div
        data-slot="questionnaire"
        data-state="answered"
        className={cn(
          "grid grid-cols-[auto_minmax(0,1fr)] gap-x-2 gap-y-0.5 rounded-xl border bg-card px-3 py-2.5 text-sm duration-200 animate-in fade-in-0",
          className,
        )}
      >
        <CircleCheckIcon aria-hidden className="mt-0.5 size-4 text-success" />
        <span className="text-muted-foreground">{question}</span>
        <span className="col-start-2 font-medium wrap-anywhere">
          <span className="sr-only">{labels.answered} </span>
          {answer}
        </span>
      </div>
    );
  }

  const toggle = (value: string, checked: boolean): void => {
    if (!multiple) setPicked(checked ? [value] : []);
    else setPicked(checked ? [...picked, value] : picked.filter((item) => item !== value));
  };
  const free = other.trim();
  const ready = picked.length > 0 || free !== "";
  return (
    <form
      data-slot="questionnaire"
      data-state="open"
      onSubmit={(event) => {
        event.preventDefault();
        if (ready) onSubmit(picked, free === "" ? undefined : free);
      }}
      className={cn("grid grid-cols-[minmax(0,1fr)] gap-3 rounded-xl border bg-card p-3 text-sm", className)}
    >
      <fieldset className="grid grid-cols-[minmax(0,1fr)] gap-1.5">
        <legend className="mb-2 flex gap-2">
          <MessageCircleQuestionIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          <span className="grid gap-0.5">
            <span className="font-medium">{question}</span>
            {description !== undefined && <span className="text-muted-foreground">{description}</span>}
          </span>
        </legend>
        {options.map((option) => (
          <label
            key={option.value}
            data-slot="questionnaire-option"
            className="group/option grid cursor-pointer grid-cols-[auto_minmax(0,1fr)] items-start gap-x-2.5 rounded-lg border px-2.5 py-2 transition-colors hover:bg-muted/50 has-checked:border-primary has-checked:bg-primary/8 has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
          >
            <input
              type={multiple ? "checkbox" : "radio"}
              name={name}
              value={option.value}
              checked={picked.includes(option.value)}
              onChange={(event) => toggle(option.value, event.currentTarget.checked)}
              className="peer sr-only"
            />
            <span
              aria-hidden
              className={cn(
                "mt-0.5 flex size-4 items-center justify-center border border-foreground/35 bg-background transition-colors peer-checked:border-primary peer-checked:bg-primary",
                multiple ? "rounded-[5px]" : "rounded-full",
              )}
            >
              <span
                className={cn(
                  "scale-0 bg-primary-foreground transition-transform duration-150 group-has-checked/option:scale-100",
                  multiple ? "size-2 rounded-[2px]" : "size-1.5 rounded-full",
                )}
              />
            </span>
            <span className="grid gap-0.5">
              <span className="font-medium">{option.label}</span>
              {option.description !== undefined && (
                <span className="text-muted-foreground">{option.description}</span>
              )}
            </span>
          </label>
        ))}
      </fieldset>
      {allowOther && (
        <input
          type="text"
          value={other}
          onChange={(event) => setOther(event.currentTarget.value)}
          aria-label={labels.other}
          placeholder={labels.other}
          className="h-8 rounded-lg border border-input bg-transparent px-2.5 outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        />
      )}
      <div className="flex flex-wrap justify-end gap-2">
        {onSkip !== undefined && (
          <Button type="button" variant="ghost" size="sm" onClick={onSkip}>
            {labels.skip}
          </Button>
        )}
        <Button type="submit" size="sm" disabled={!ready}>
          {labels.submit}
        </Button>
      </div>
    </form>
  );
}

export { type QuestionOption, Questionnaire, type QuestionnaireLabels };
