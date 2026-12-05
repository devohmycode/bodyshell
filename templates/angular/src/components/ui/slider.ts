// A value within a range: its name, the value beside it and a track that
// fills up to the thumb, in steps. On a native range input dressed by the
// theme: the arrow keys move it by a step, Page Up and Page Down by a tenth
// of the range, Home and End to its ends, and a screen reader hears a slider
// with its value.
import { booleanAttribute, Component, computed, input, model } from "@angular/core";
import { cn } from "cn";

import { uniqueId } from "./lib/id";

/** The track and the thumb, drawn over the browser's own (WebKit and Blink, then Firefox). */
const rangeClass =
  "peer h-5 w-full min-w-0 cursor-pointer appearance-none bg-transparent outline-none disabled:cursor-not-allowed disabled:opacity-50 [&::-webkit-slider-runnable-track]:h-1.5 [&::-webkit-slider-runnable-track]:rounded-full [&::-webkit-slider-runnable-track]:bg-[linear-gradient(to_right,var(--primary)_var(--fill),var(--input)_var(--fill))] [&::-webkit-slider-thumb]:-mt-[5px] [&::-webkit-slider-thumb]:size-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-primary [&::-webkit-slider-thumb]:bg-background [&::-webkit-slider-thumb]:shadow-sm [&::-webkit-slider-thumb]:transition-shadow focus-visible:[&::-webkit-slider-thumb]:ring-3 focus-visible:[&::-webkit-slider-thumb]:ring-ring/50 [&::-moz-range-track]:h-1.5 [&::-moz-range-track]:rounded-full [&::-moz-range-track]:bg-input [&::-moz-range-progress]:h-1.5 [&::-moz-range-progress]:rounded-full [&::-moz-range-progress]:bg-primary [&::-moz-range-thumb]:size-3 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-primary [&::-moz-range-thumb]:bg-background [&::-moz-range-thumb]:shadow-sm focus-visible:[&::-moz-range-thumb]:ring-3 focus-visible:[&::-moz-range-thumb]:ring-ring/50 aria-invalid:[&::-webkit-slider-thumb]:border-destructive aria-invalid:[&::-moz-range-thumb]:border-destructive";

/**
 * The slider, its name as content:
 * `<app-slider [(value)]="volume" [step]="5">Volume</app-slider>`.
 */
@Component({
  selector: "app-slider",
  host: {
    "data-slot": "slider",
    "[class]": "classes()",
    "[attr.data-disabled]": "disabled() ? '' : null",
    // This names the slider inside, not the element around it.
    "[attr.aria-label]": "null",
  },
  template: `
    <div class="flex items-baseline justify-between gap-3">
      <label
        [attr.for]="id"
        class="font-medium wrap-anywhere empty:hidden group-data-disabled/slider:opacity-50"
        ><ng-content
      /></label>
      <output
        [attr.for]="id"
        aria-hidden="true"
        class="ml-auto text-muted-foreground tabular-nums group-data-disabled/slider:opacity-50"
        >{{ shown() }}</output
      >
    </div>
    <input
      type="range"
      [id]="id"
      [class]="range"
      [attr.name]="name()"
      [min]="min()"
      [max]="max()"
      [step]="step()"
      [value]="value()"
      [disabled]="disabled()"
      [attr.aria-label]="ariaLabel()"
      [attr.aria-valuetext]="shown()"
      [attr.aria-invalid]="invalid() ? 'true' : null"
      [style.--fill]="fill()"
      (input)="change($event)"
    />
  `,
})
class Slider {
  /** The value: `[(value)]`, or `[value]` and `(valueChange)`. */
  readonly value = model(0);
  readonly min = input(0);
  readonly max = input(100);
  /** How far one press of an arrow key moves it; the value stays on these steps. */
  readonly step = input(1);
  /** How the value is written beside the name and heard: "40%". The number as is otherwise. */
  readonly format = input<(value: number) => string>(String);
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Its value is wrong: the thumb is edged in red (`aria-invalid`). */
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly name = input<string>();
  /** What a screen reader says for a slider that has no name beside it. */
  readonly ariaLabel = input<string>(undefined, { alias: "aria-label" });
  readonly userClass = input("", { alias: "class" });

  protected readonly id = uniqueId("slider");
  protected readonly range = rangeClass;

  protected readonly shown = computed(() => this.format()(this.value()));
  /** How far the track is filled, from its start to the thumb. */
  protected readonly fill = computed(() => {
    const share = (this.value() - this.min()) / (this.max() - this.min() || 1);
    return `${Math.min(1, Math.max(0, share)) * 100}%`;
  });
  protected readonly classes = computed(() =>
    cn("group/slider grid gap-1.5 text-sm", this.userClass()),
  );

  protected change(event: Event): void {
    this.value.set((event.target as HTMLInputElement).valueAsNumber);
  }
}

export { Slider };
