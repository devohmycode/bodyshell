// One choice among a few, all in sight: round buttons in a group, each with
// its label and an optional line under it. On native radio buttons hidden
// under the drawn circles, which share one name: the group is one stop for
// the Tab key, the arrow keys move the choice, and a form or a screen reader
// sees radio buttons.
import {
  booleanAttribute,
  Component,
  computed,
  Directive,
  inject,
  input,
  model,
} from "@angular/core";
import { cn } from "cn";

import { uniqueId } from "./lib/id";

/**
 * The group, named with `aria-label` or `aria-labelledby`:
 * `<div appRadioGroup [(value)]="plan">`, its choices inside.
 */
@Directive({
  selector: "[appRadioGroup]",
  host: {
    "data-slot": "radio-group",
    role: "radiogroup",
    "[attr.aria-disabled]": "disabled() || null",
    "[attr.aria-invalid]": "invalid() || null",
    "[attr.aria-orientation]": "orientation()",
    "[class]": "classes()",
  },
})
class RadioGroup {
  /** The value of the choice made: `[(value)]`, or `[value]` and `(valueChange)`. */
  readonly value = model<string>();
  /** Every choice is out of reach. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** The choice is wrong: the circles are edged in red (`aria-invalid`). */
  readonly invalid = input(false, { transform: booleanAttribute });
  /** The choices in a column, or side by side. */
  readonly orientation = input<"vertical" | "horizontal">("vertical");
  /** The name a form sends the choice under; one is made up otherwise. */
  readonly name = input<string>();
  readonly userClass = input("", { alias: "class" });

  private readonly id = uniqueId("radio-group");
  /** What ties the radio buttons together, so that the arrow keys move between them. */
  readonly groupName = computed(() => this.name() ?? this.id);

  protected readonly classes = computed(() =>
    cn(
      "grid gap-2 text-sm",
      this.orientation() === "horizontal" && "flex flex-wrap gap-x-4",
      this.userClass(),
    ),
  );
}

/** One choice, its label as content: `<app-radio value="team">Team</app-radio>`. */
@Component({
  selector: "app-radio",
  host: {
    "data-slot": "radio",
    "[class]": "classes()",
    "[attr.data-checked]": "checked() ? '' : null",
    "[attr.data-disabled]": "off() ? '' : null",
  },
  template: `
    <input
      type="radio"
      class="peer sr-only"
      [id]="id"
      [name]="group.groupName()"
      [value]="value()"
      [checked]="checked()"
      [disabled]="off()"
      [attr.aria-describedby]="description() === undefined ? null : id + '-description'"
      (change)="group.value.set(value())"
    />
    <label
      data-slot="radio-control"
      [attr.for]="id"
      [attr.data-checked]="checked() ? '' : null"
      [attr.data-disabled]="off() ? '' : null"
      [attr.data-invalid]="group.invalid() ? '' : null"
      class="relative mt-0.5 inline-flex size-4 shrink-0 items-center justify-center rounded-full border border-input bg-background transition-colors peer-focus-visible:border-ring peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50 after:absolute after:-inset-2 data-checked:border-primary data-checked:bg-primary data-disabled:cursor-not-allowed data-disabled:opacity-50 data-invalid:border-destructive dark:bg-input/30 dark:data-checked:bg-primary"
    >
      @if (checked()) {
        <span
          data-slot="radio-indicator"
          class="size-1.5 animate-in rounded-full bg-primary-foreground duration-150 zoom-in-50 motion-reduce:animate-none"
        ></span>
      }
    </label>
    <label
      [attr.for]="id"
      class="wrap-anywhere group-data-disabled/radio:cursor-not-allowed group-data-disabled/radio:opacity-50"
    >
      <ng-content />
    </label>
    @if (description(); as note) {
      <p
        [id]="id + '-description'"
        class="col-start-2 text-xs wrap-anywhere text-muted-foreground group-data-disabled/radio:opacity-50"
      >
        {{ note }}
      </p>
    }
  `,
})
class Radio {
  readonly value = input.required<string>();
  /** This choice alone is out of reach; the arrow keys skip it. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** A line under the label, which a screen reader reads after it. */
  readonly description = input<string>();
  readonly userClass = input("", { alias: "class" });

  protected readonly group = inject(RadioGroup);
  protected readonly id = uniqueId("radio");

  protected readonly checked = computed(() => this.group.value() === this.value());
  protected readonly off = computed(() => this.disabled() || this.group.disabled());
  protected readonly classes = computed(() =>
    cn("group/radio grid grid-cols-[auto_1fr] items-start gap-x-2 gap-y-0.5", this.userClass()),
  );
}

export { Radio, RadioGroup };
