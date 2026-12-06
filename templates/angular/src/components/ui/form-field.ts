// A field of a form: its label or legend, "(optional)" when it may stay
// empty, a description, and what is wrong with its answer. Both notes are
// tied to the field by `aria-describedby`, the error by `aria-invalid` too.
// A text in a native field, or several lines in a text area; choices, one or
// several, as radio buttons or boxes.
import { booleanAttribute, Component, computed, input, model, output } from "@angular/core";
import { cn } from "cn";

import { inputClass } from "./input";
import { textareaClass } from "./textarea";
import { uniqueId } from "./lib/id";

export interface FieldLabels {
  /** After the label of a field that may stay empty. */
  readonly optional: string;
}

/**
 * A text: its label, its field (an area that grows with several lines, with
 * `multiline`) and its notes. `[(value)]` holds the text.
 */
@Component({
  selector: "app-text-field",
  host: { class: "grid gap-1" },
  template: `
    <label
      [attr.for]="id"
      class="text-sm font-medium wrap-anywhere"
      [class.opacity-50]="disabled()"
      [class.cursor-not-allowed]="disabled()"
    >
      {{ label() }}
      @if (optional()) {
        <span class="font-normal text-muted-foreground">{{ labels().optional }}</span>
      }
    </label>
    @if (multiline()) {
      <textarea
        [id]="id"
        [class]="area()"
        [attr.name]="name()"
        [attr.placeholder]="placeholder()"
        [value]="value()"
        [required]="!optional()"
        [disabled]="disabled()"
        [attr.aria-invalid]="error() === undefined ? null : 'true'"
        [attr.aria-describedby]="about()"
        (input)="write($event)"
      ></textarea>
    } @else {
      <input
        [id]="id"
        [class]="field()"
        autocomplete="off"
        [attr.name]="name()"
        [attr.placeholder]="placeholder()"
        [type]="type()"
        [value]="value()"
        [required]="!optional()"
        [disabled]="disabled()"
        [attr.aria-invalid]="error() === undefined ? null : 'true'"
        [attr.aria-describedby]="about()"
        (input)="write($event)"
      />
    }
    @if (description(); as note) {
      <p [id]="id + '-description'" class="text-xs wrap-anywhere text-muted-foreground">
        {{ note }}
      </p>
    }
    @if (error(); as problem) {
      <p [id]="id + '-problem'" class="text-xs text-destructive">{{ problem }}</p>
    }
  `,
})
class TextField {
  readonly label = input.required<string>();
  /** The text written: `[value]` and `(valueChange)`, or `[(value)]`. */
  readonly value = model("");
  readonly optional = input(false, { transform: booleanAttribute });
  readonly description = input<string>();
  /** What is wrong with the answer, in the reader's language. */
  readonly error = input<string>();
  readonly size = input<"xs" | "sm">("sm");
  readonly placeholder = input<string>();
  readonly type = input("text");
  readonly name = input<string>();
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Several lines, in an area that grows with them up to a height. */
  readonly multiline = input(false, { transform: booleanAttribute });
  readonly labels = input.required<FieldLabels>();
  /** For the field itself. */
  readonly userClass = input("", { alias: "class" });

  protected readonly id = uniqueId("field");

  protected readonly field = computed(() =>
    cn(inputClass, this.size() === "xs" ? "h-7 text-xs" : "h-8 text-sm", this.userClass()),
  );

  protected readonly area = computed(() => cn(textareaClass, this.userClass()));

  /** The notes that describe the field, by their ids. */
  protected readonly about = computed(() => {
    const notes = [
      this.description() === undefined ? undefined : `${this.id}-description`,
      this.error() === undefined ? undefined : `${this.id}-problem`,
    ].filter((note) => note !== undefined);
    return notes.length === 0 ? null : notes.join(" ");
  });

  protected write(event: Event): void {
    this.value.set((event.target as HTMLInputElement | HTMLTextAreaElement).value);
  }
}

export interface ChoiceOption {
  readonly id: string;
  readonly label: string;
  readonly description?: string | undefined;
  readonly checked: boolean;
}

/** Choices, one (radio buttons) or several (boxes), then what it holds, such as a text of the reader's own. */
@Component({
  selector: "app-choice-field",
  host: { class: "contents" },
  template: `
    <fieldset
      class="grid gap-1"
      [attr.aria-invalid]="error() !== undefined"
      [attr.aria-describedby]="about()"
    >
      <legend class="mb-1 text-sm font-medium wrap-anywhere">
        {{ legend() }}
        @if (optional()) {
          <span class="font-normal text-muted-foreground">{{ labels().optional }}</span>
        }
      </legend>
      @for (option of options(); track option.id) {
        <label class="flex items-start gap-2 text-sm">
          <input
            [type]="multiple() ? 'checkbox' : 'radio'"
            [name]="id"
            class="mt-0.5 size-4 shrink-0 accent-primary"
            [checked]="option.checked"
            [disabled]="disabled()"
            (change)="choose.emit(option.id)"
          />
          <span class="grid gap-0.5">
            <span class="wrap-anywhere">{{ option.label }}</span>
            @if (option.description; as note) {
              <span class="text-xs wrap-anywhere text-muted-foreground">{{ note }}</span>
            }
          </span>
        </label>
      }
      <ng-content />
      @if (description(); as note) {
        <p [id]="id + '-description'" class="text-xs wrap-anywhere text-muted-foreground">
          {{ note }}
        </p>
      }
      @if (error(); as problem) {
        <p [id]="id + '-problem'" class="text-xs text-destructive">{{ problem }}</p>
      }
    </fieldset>
  `,
})
class ChoiceField {
  readonly legend = input.required<string>();
  readonly options = input.required<ReadonlyArray<ChoiceOption>>();
  readonly optional = input(false, { transform: booleanAttribute });
  readonly description = input<string>();
  readonly error = input<string>();
  /** Several may be ticked: boxes, in place of radio buttons. */
  readonly multiple = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly labels = input.required<FieldLabels>();
  /** An option was ticked or unticked: its id. */
  readonly choose = output<string>();

  protected readonly id = uniqueId("choice");

  protected readonly about = computed(() => {
    const notes = [
      this.description() === undefined ? undefined : `${this.id}-description`,
      this.error() === undefined ? undefined : `${this.id}-problem`,
    ].filter((note) => note !== undefined);
    return notes.length === 0 ? null : notes.join(" ");
  });
}

export { ChoiceField, TextField };
