// A field that turns what is typed into tags, each with a button to remove
// it. Enter or a comma adds a tag, leaving the field or pasting does too, and
// Backspace in the empty field removes the last one. A hint can sit under it,
// and `max` caps the number of tags. After the TagsInput of the Bodyshell Vue
// template.
import { cn } from "cn";
import { XIcon } from "lucide-react";
import { type ClipboardEvent, type KeyboardEvent, useId, useState } from "react";

export interface TagsInputLabels {
  /** Names the button that removes a tag. */
  readonly remove: (tag: string) => string;
}

function TagsInput({
  label,
  value,
  onValueChange,
  placeholder,
  hint,
  max,
  disabled = false,
  labels,
  className,
}: {
  readonly label: string;
  readonly value: ReadonlyArray<string>;
  readonly onValueChange: (value: string[]) => void;
  readonly placeholder?: string;
  readonly hint?: string;
  /** The most tags that can be entered. */
  readonly max?: number;
  readonly disabled?: boolean;
  readonly labels: TagsInputLabels;
  readonly className?: string;
}) {
  const id = useId();
  const note = `${id}-note`;
  const [draft, setDraft] = useState("");
  const full = max !== undefined && value.length >= max;

  /** Adds the tags that are new and not empty, up to `max`, and empties the field. */
  const add = (texts: ReadonlyArray<string>) => {
    const next = [...value];
    for (const text of texts) {
      const tag = text.trim();
      if (tag === "" || next.includes(tag) || (max !== undefined && next.length >= max)) continue;
      next.push(tag);
    }
    if (next.length !== value.length) onValueChange(next);
    setDraft("");
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter" || event.key === ",") {
      // A comma never stays in the field: it adds the tag typed, if any.
      if (event.key === "," || draft.trim() !== "") event.preventDefault();
      add([draft]);
    } else if (event.key === "Backspace" && draft === "" && value.length > 0) {
      onValueChange(value.slice(0, -1));
    }
  };

  const onPaste = (event: ClipboardEvent<HTMLInputElement>) => {
    const text = event.clipboardData.getData("text");
    if (!/[,\n]/.test(text)) return;
    event.preventDefault();
    add(`${draft}${text}`.split(/[,\n]/));
  };

  return (
    <div data-slot="tags-input" className={cn("grid gap-1", className)}>
      <label htmlFor={id} className="text-sm font-medium wrap-anywhere">
        {label}
      </label>
      <div
        className={cn(
          "flex min-h-8 w-full flex-wrap items-center gap-1 rounded-lg border border-input p-1 transition-colors focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 dark:bg-foreground/4",
          disabled && "opacity-50",
        )}
      >
        {value.map((tag) => (
          <span
            key={tag}
            className="inline-flex h-6 max-w-full items-center gap-0.5 rounded-md bg-muted pr-0.5 pl-2 text-xs"
          >
            <span className="truncate">{tag}</span>
            <button
              type="button"
              disabled={disabled}
              aria-label={labels.remove(tag)}
              onClick={() => onValueChange(value.filter((entry) => entry !== tag))}
              className="grid size-5 shrink-0 place-items-center rounded text-muted-foreground transition-colors outline-none hover:bg-background hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <XIcon className="size-3" />
            </button>
          </span>
        ))}
        <input
          id={id}
          value={draft}
          disabled={disabled}
          placeholder={full ? undefined : placeholder}
          autoComplete="off"
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={onKeyDown}
          onPaste={onPaste}
          onBlur={() => add([draft])}
          {...(hint === undefined ? {} : { "aria-describedby": note })}
          className="h-6 min-w-24 flex-1 bg-transparent px-1 text-sm outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed"
        />
      </div>
      {hint === undefined ? null : (
        <p id={note} className="text-xs wrap-anywhere text-muted-foreground">
          {hint}
        </p>
      )}
    </div>
  );
}

export { TagsInput };
