// One setting: its label beside its control, and a hint under the control.
import { Component, input } from "@angular/core";

@Component({
  selector: "app-setting",
  host: { class: "grid gap-1.5 sm:grid-cols-[12rem_1fr] sm:items-start sm:gap-4" },
  template: `
    <label [attr.for]="controlId()" class="pt-1.5 text-sm font-medium">{{ label() }}</label>
    <div class="grid gap-1">
      <ng-content />
      @if (hint() !== undefined) {
        <p class="text-xs text-muted-foreground">{{ hint() }}</p>
      }
    </div>
  `,
})
export class Setting {
  /** The control's id, which the label names. */
  readonly controlId = input.required<string>({ alias: "for" });
  readonly label = input.required<string>();
  readonly hint = input<string>();
}
