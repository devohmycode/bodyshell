// A checkbox whose check draws itself, with a state for "some of them", and
// its label beside it. After the Checkbox of affectUI (MIT), on a native
// checkbox hidden under the drawn box: Space ticks it, a click on its label
// too, and a form or a screen reader sees a checkbox.
import { booleanAttribute, Component, computed, input, model } from "@angular/core";
import { cn } from "cn";

import { uniqueId } from "./lib/id";

@Component({
  selector: "app-checkbox",
  host: {
    "data-slot": "checkbox",
    "[class]": "classes()",
    "[attr.data-checked]": "checked() ? '' : null",
    "[attr.data-indeterminate]": "indeterminate() ? '' : null",
    "[attr.data-disabled]": "disabled() ? '' : null",
    // This names the checkbox inside, not the element around it.
    "[attr.aria-label]": "null",
  },
  template: `
    <input
      type="checkbox"
      class="peer sr-only"
      [id]="id"
      [attr.name]="name()"
      [attr.aria-label]="ariaLabel()"
      [attr.aria-invalid]="invalid() ? 'true' : null"
      [checked]="checked()"
      [indeterminate]="indeterminate()"
      [disabled]="disabled()"
      (change)="toggle($event)"
    />
    <label
      data-slot="checkbox-control"
      [attr.for]="id"
      [attr.data-checked]="checked() ? '' : null"
      [attr.data-indeterminate]="indeterminate() ? '' : null"
      [attr.data-disabled]="disabled() ? '' : null"
      [attr.data-invalid]="invalid() ? '' : null"
      class="relative inline-flex size-4 shrink-0 items-center justify-center rounded-[5px] border border-input bg-background transition-colors peer-focus-visible:border-ring peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50 after:absolute after:-inset-2 data-checked:border-primary data-checked:bg-primary data-checked:text-primary-foreground data-disabled:cursor-not-allowed data-disabled:opacity-50 data-indeterminate:border-primary data-indeterminate:bg-primary data-indeterminate:text-primary-foreground data-invalid:border-destructive dark:bg-input/30 dark:data-checked:bg-primary dark:data-indeterminate:bg-primary"
    >
      @if (checked() || indeterminate()) {
        <span data-slot="checkbox-indicator" class="grid place-items-center">
          <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" class="size-3.5">
            @if (indeterminate()) {
              <path d="M4 8h8" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
            } @else {
              <path
                d="M3.5 8.4l3 3 6-6.8"
                pathLength="1"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                class="animate-check [stroke-dasharray:1]"
              />
            }
          </svg>
        </span>
      }
    </label>
    <label [attr.for]="id" class="empty:hidden group-data-disabled/checkbox:opacity-50">
      <ng-content />
    </label>
  `,
})
class Checkbox {
  /** Whether it is ticked: `[checked]` and `(checkedChange)`, or `[(checked)]`. */
  readonly checked = model(false);
  /** Some of what it stands for is ticked: it shows a dash. */
  readonly indeterminate = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Its value is wrong: it is edged in red (`aria-invalid`). */
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly name = input<string>();
  /** What a screen reader says for a box that has no label beside it. */
  readonly ariaLabel = input<string>(undefined, { alias: "aria-label" });
  readonly userClass = input("", { alias: "class" });

  protected readonly id = uniqueId("checkbox");
  protected readonly classes = computed(() =>
    cn("group/checkbox relative flex items-center gap-2 text-sm", this.userClass()),
  );

  protected toggle(event: Event): void {
    this.checked.set((event.target as HTMLInputElement).checked);
  }
}

export { Checkbox };
