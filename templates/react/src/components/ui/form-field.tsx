// A field of a form: its label or legend, "(optional)" when it may stay
// empty, a description, and what is wrong with its answer. The description
// and the error are tied to the field by `aria-describedby`, the error by
// `aria-invalid` too. A text or a number in a field; several lines in a text
// area; choices, one or several, as radio buttons or boxes, with a text of the
// reader's own when the form takes one.
import { cn } from "cn";
import { type ComponentProps, type ReactNode, useId } from "react";

import { Input } from "./input.tsx";
import { Textarea } from "./textarea.tsx";

export interface FieldLabels {
  /** After the label of a field that may stay empty. */
  readonly optional: string;
}

interface Notes {
  readonly description?: string | undefined;
  /** What is wrong with the answer, in the reader's language. */
  readonly error?: string | undefined;
}

/** The ids of a field's notes, what its control says of them, and the notes themselves. */
function useNotes({ description, error }: Notes) {
  const id = useId();
  const described = `${id}-description`;
  const wrong = `${id}-problem`;
  const about = [description === undefined ? undefined : described, error === undefined ? undefined : wrong]
    .filter((part) => part !== undefined)
    .join(" ");
  return {
    id,
    aria: {
      "aria-invalid": error !== undefined,
      ...(about === "" ? {} : { "aria-describedby": about }),
    },
    notes: (
      <>
        {description === undefined ? null : (
          <p id={described} data-slot="field-description" className="text-xs wrap-anywhere text-muted-foreground">
            {description}
          </p>
        )}
        {error === undefined ? null : (
          <p
            id={wrong}
            data-slot="field-error"
            className="text-xs text-destructive motion-safe:transition-opacity motion-safe:duration-120 motion-safe:ease-out motion-safe:starting:opacity-0"
          >
            {error}
          </p>
        )}
      </>
    ),
  };
}

function Legend({
  label,
  optional,
  labels,
}: {
  readonly label: string;
  readonly optional: boolean;
  readonly labels: FieldLabels;
}) {
  return (
    <>
      {label}
      {optional ? <span className="font-normal text-muted-foreground"> {labels.optional}</span> : null}
    </>
  );
}

/** A text or a number: its label, its field and its notes. */
function TextField({
  label,
  optional = false,
  description,
  error,
  size = "sm",
  labels,
  className,
  ...input
}: Omit<ComponentProps<typeof Input>, "id" | "size" | "aria-invalid" | "aria-describedby"> &
  Notes & {
    readonly label: string;
    readonly optional?: boolean;
    readonly size?: "xs" | "sm";
    readonly labels: FieldLabels;
  }) {
  const { id, aria, notes } = useNotes({ description, error });
  return (
    <div data-slot="text-field" className="grid gap-1">
      <label htmlFor={id} className="text-sm font-medium wrap-anywhere">
        <Legend label={label} optional={optional} labels={labels} />
      </label>
      <Input
        id={id}
        className={cn(size === "xs" ? "h-7 text-xs" : "h-8 text-sm", className)}
        autoComplete="off"
        required={!optional}
        {...input}
        {...aria}
      />
      {notes}
    </div>
  );
}

/** Several lines of text: its label, its area and its notes. */
function TextAreaField({
  label,
  optional = false,
  description,
  error,
  labels,
  ...area
}: Omit<ComponentProps<typeof Textarea>, "id" | "aria-invalid" | "aria-describedby"> &
  Notes & {
    readonly label: string;
    readonly optional?: boolean;
    readonly labels: FieldLabels;
  }) {
  const { id, aria, notes } = useNotes({ description, error });
  return (
    <div className="grid gap-1">
      <label htmlFor={id} className="text-sm font-medium wrap-anywhere">
        <Legend label={label} optional={optional} labels={labels} />
      </label>
      <Textarea id={id} required={!optional} {...area} {...aria} />
      {notes}
    </div>
  );
}

export interface ChoiceOption {
  readonly id: string;
  readonly label: string;
  readonly description?: string | undefined;
  readonly checked: boolean;
}

/** Choices, one (radio buttons) or several (boxes), then `children`, such as a text of the reader's own. */
function ChoiceField({
  legend,
  optional = false,
  description,
  error,
  options,
  multiple = false,
  disabled = false,
  onChoose,
  labels,
  children,
}: Notes & {
  readonly legend: string;
  readonly optional?: boolean;
  readonly options: ReadonlyArray<ChoiceOption>;
  readonly multiple?: boolean;
  readonly disabled?: boolean;
  /** An option was ticked or unticked. */
  readonly onChoose: (id: string) => void;
  readonly labels: FieldLabels;
  readonly children?: ReactNode;
}) {
  const { id, aria, notes } = useNotes({ description, error });
  return (
    <fieldset className="grid gap-1" {...aria}>
      <legend className="mb-1 text-sm font-medium wrap-anywhere">
        <Legend label={legend} optional={optional} labels={labels} />
      </legend>
      {options.map((option) => (
        <label key={option.id} className="flex items-start gap-2 text-sm">
          <input
            type={multiple ? "checkbox" : "radio"}
            name={id}
            className="mt-0.5 size-4 shrink-0 accent-primary"
            checked={option.checked}
            disabled={disabled}
            onChange={() => onChoose(option.id)}
          />
          <span className="grid gap-0.5">
            <span className="wrap-anywhere">{option.label}</span>
            {option.description === undefined ? null : (
              <span className="text-xs wrap-anywhere text-muted-foreground">{option.description}</span>
            )}
          </span>
        </label>
      ))}
      {children}
      {notes}
    </fieldset>
  );
}

export { ChoiceField, TextAreaField, TextField };
