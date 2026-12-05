// A switch for a setting that applies at once, with its label before it.
// After the Switch of affectUI (MIT), on a native checkbox with the switch
// role, hidden under the drawn track: Space turns it, a click on its label
// too.
import { booleanAttribute, Component, computed, input, model } from "@angular/core";
import { cn } from "cn";

import { uniqueId } from "./lib/id";

@Component({
  selector: "app-switch",
  host: {
    "data-slot": "switch",
    "[class]": "classes()",
    "[attr.data-checked]": "checked() ? '' : null",
    "[attr.data-disabled]": "disabled() ? '' : null",
    // This names the switch inside, not the element around it.
    "[attr.aria-label]": "null",
  },
  template: `
    <label [attr.for]="id" class="empty:hidden group-data-disabled/switch:opacity-50">
      <ng-content />
    </label>
    <input
      type="checkbox"
      role="switch"
      class="peer sr-only"
      [id]="id"
      [attr.name]="name()"
      [attr.aria-label]="ariaLabel()"
      [checked]="checked()"
      [disabled]="disabled()"
      (change)="toggle($event)"
    />
    <label
      data-slot="switch-control"
      [attr.for]="id"
      [attr.data-checked]="checked() ? '' : null"
      [attr.data-disabled]="disabled() ? '' : null"
      class="relative inline-flex h-[1.15rem] w-8 shrink-0 items-center rounded-full border border-transparent bg-input transition-colors peer-focus-visible:border-ring peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50 after:absolute after:-inset-x-1 after:-inset-y-2 data-checked:bg-primary data-disabled:cursor-not-allowed data-disabled:opacity-50 dark:bg-input/80 dark:data-checked:bg-primary"
    >
      <span
        data-slot="switch-thumb"
        [attr.data-checked]="checked() ? '' : null"
        class="pointer-events-none block size-4 rounded-full bg-background shadow-sm transition-transform duration-200 ease-out data-checked:translate-x-[calc(100%-2px)] dark:bg-foreground dark:data-checked:bg-primary-foreground"
      ></span>
    </label>
  `,
})
class Switch {
  /** Whether it is on: `[checked]` and `(checkedChange)`, or `[(checked)]`. */
  readonly checked = model(false);
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly name = input<string>();
  /** What a screen reader says for a switch that has no label before it. */
  readonly ariaLabel = input<string>(undefined, { alias: "aria-label" });
  readonly userClass = input("", { alias: "class" });

  protected readonly id = uniqueId("switch");
  protected readonly classes = computed(() =>
    cn("group/switch relative flex items-center gap-3 text-sm", this.userClass()),
  );

  protected toggle(event: Event): void {
    this.checked.set((event.target as HTMLInputElement).checked);
  }
}

export { Switch };
