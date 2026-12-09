// A field of a form: its label or legend, "(optional)" when it may stay
// empty, a description, and what is wrong with its answer. Both notes are
// tied to the field by `aria-describedby`, the error by `aria-invalid` too.
// A text in a field, or several lines in an area, on Kobalte's TextField;
// choices, one or several, as radio buttons or boxes.
import type { PolymorphicProps } from "@kobalte/core/polymorphic";
import * as TextFieldPrimitive from "@kobalte/core/text-field";
import { cn } from "cn";
import { createUniqueId, For, type JSX, Show, splitProps, type ValidComponent } from "solid-js";

import { inputClass } from "./input.tsx";
import { textareaClass } from "./textarea.tsx";

export interface FieldLabels {
  /** After the label of a field that may stay empty. */
  readonly optional: string;
}

function Legend(props: {
  readonly label: string;
  readonly optional: boolean;
  readonly labels: FieldLabels;
}) {
  return (
    <>
      {props.label}
      <Show when={props.optional}>
        <span class="font-normal text-muted-foreground"> {props.labels.optional}</span>
      </Show>
    </>
  );
}

type TextFieldProps<T extends ValidComponent = "div"> = TextFieldPrimitive.TextFieldRootProps<T> & {
  readonly label: string;
  readonly optional?: boolean;
  readonly description?: string | undefined;
  /** What is wrong with the answer, in the reader's language. */
  readonly error?: string | undefined;
  readonly size?: "xs" | "sm";
  readonly placeholder?: string | undefined;
  readonly type?: string | undefined;
  /** Several lines, in an area that grows with them up to a height. */
  readonly multiline?: boolean;
  readonly labels: FieldLabels;
  readonly class?: string | undefined;
};

/** A text: its label, its field (or its area) and its notes. `onChange` gives the new text. */
function TextField<T extends ValidComponent = "div">(
  props: PolymorphicProps<T, TextFieldProps<T>>,
) {
  const [local, others] = splitProps(props as TextFieldProps, [
    "label",
    "optional",
    "description",
    "error",
    "size",
    "placeholder",
    "type",
    "multiline",
    "labels",
    "class",
  ]);
  return (
    <TextFieldPrimitive.Root
      class="grid gap-1"
      validationState={local.error === undefined ? "valid" : "invalid"}
      required={local.optional !== true}
      {...others}
    >
      <TextFieldPrimitive.Label class="text-sm font-medium wrap-anywhere">
        <Legend label={local.label} optional={local.optional === true} labels={local.labels} />
      </TextFieldPrimitive.Label>
      <Show
        when={local.multiline}
        fallback={
          <TextFieldPrimitive.Input
            class={cn(inputClass, local.size === "xs" ? "h-7 text-xs" : "h-8 text-sm", local.class)}
            autocomplete="off"
            placeholder={local.placeholder}
            type={local.type ?? "text"}
          />
        }
      >
        <TextFieldPrimitive.TextArea
          class={cn(textareaClass, local.class)}
          placeholder={local.placeholder}
        />
      </Show>
      <Show when={local.description}>
        {(description) => (
          <TextFieldPrimitive.Description class="text-xs wrap-anywhere text-muted-foreground">
            {description()}
          </TextFieldPrimitive.Description>
        )}
      </Show>
      <TextFieldPrimitive.ErrorMessage class="text-xs text-destructive">
        {local.error}
      </TextFieldPrimitive.ErrorMessage>
    </TextFieldPrimitive.Root>
  );
}

export interface ChoiceOption {
  readonly id: string;
  readonly label: string;
  readonly description?: string | undefined;
  readonly checked: boolean;
}

/** Choices, one (radio buttons) or several (boxes), then `children`, such as a text of the reader's own. */
function ChoiceField(props: {
  readonly legend: string;
  readonly optional?: boolean;
  readonly description?: string | undefined;
  readonly error?: string | undefined;
  readonly options: ReadonlyArray<ChoiceOption>;
  readonly multiple?: boolean;
  readonly disabled?: boolean;
  /** An option was ticked or unticked. */
  readonly onChoose: (id: string) => void;
  readonly labels: FieldLabels;
  readonly children?: JSX.Element;
}) {
  const id = createUniqueId();
  const described = `${id}-description`;
  const wrong = `${id}-problem`;
  const about = () =>
    [
      props.description === undefined ? undefined : described,
      props.error === undefined ? undefined : wrong,
    ]
      .filter((part) => part !== undefined)
      .join(" ");
  return (
    <fieldset
      class="grid gap-1"
      aria-invalid={props.error !== undefined}
      aria-describedby={about() === "" ? undefined : about()}
    >
      <legend class="mb-1 text-sm font-medium wrap-anywhere">
        <Legend label={props.legend} optional={props.optional === true} labels={props.labels} />
      </legend>
      <For each={props.options}>
        {(option) => (
          <label class="flex items-start gap-2 text-sm">
            <input
              type={props.multiple === true ? "checkbox" : "radio"}
              name={id}
              class="mt-0.5 size-4 shrink-0 accent-primary"
              checked={option.checked}
              disabled={props.disabled}
              onChange={() => props.onChoose(option.id)}
            />
            <span class="grid gap-0.5">
              <span class="wrap-anywhere">{option.label}</span>
              <Show when={option.description}>
                <span class="text-xs wrap-anywhere text-muted-foreground">
                  {option.description}
                </span>
              </Show>
            </span>
          </label>
        )}
      </For>
      {props.children}
      <Show when={props.description !== undefined}>
        <p id={described} class="text-xs wrap-anywhere text-muted-foreground">
          {props.description}
        </p>
      </Show>
      <Show when={props.error !== undefined}>
        <p id={wrong} class="text-xs text-destructive">
          {props.error}
        </p>
      </Show>
    </fieldset>
  );
}

export { ChoiceField, TextField };
