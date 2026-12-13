// How far something is: a bar, which runs from side to side while the end
// is unknown (`indeterminate`), and a ring for a small place. After the
// progress marks of affectUI and beUI (MIT). A screen reader hears the bar as
// a progress bar, with its share as the reader's language writes it.
import {
  booleanAttribute,
  Component,
  computed,
  DestroyRef,
  Directive,
  inject,
  input,
  signal,
} from "@angular/core";
import { cn } from "cn";

import { uniqueId } from "./lib/id";

export interface ProgressLabels {
  /** The share done as the reader's language writes it, `{value}` standing for it, from 0 to 100: "{value}%". */
  readonly value: string;
}

/** The bar; what stands inside it (a label, the value) is drawn over the track. */
@Component({
  selector: "app-progress",
  host: {
    "data-slot": "progress",
    role: "progressbar",
    "[attr.aria-valuemin]": "indeterminate() ? null : min()",
    "[attr.aria-valuemax]": "indeterminate() ? null : max()",
    "[attr.aria-valuenow]": "indeterminate() ? null : value()",
    "[attr.aria-valuetext]": "indeterminate() ? null : valueLabel()",
    "[attr.aria-labelledby]": "labelId()",
    "[attr.data-indeterminate]": "indeterminate() ? '' : null",
    "[class]": "classes()",
  },
  template: `
    <ng-content />
    <div data-slot="progress-track" class="relative h-1.5 w-full overflow-hidden rounded-full bg-muted">
      <div
        data-slot="progress-indicator"
        class="h-full rounded-full bg-primary transition-[width] duration-300 ease-out group-data-indeterminate/progress:w-2/5 group-data-indeterminate/progress:animate-indeterminate"
        [style.width]="indeterminate() ? null : percent() + '%'"
      ></div>
    </div>
  `,
})
class Progress {
  readonly value = input(0);
  readonly min = input(0);
  readonly max = input(100);
  /** The end is unknown: the bar runs from side to side. */
  readonly indeterminate = input(false, { transform: booleanAttribute });
  readonly labels = input.required<ProgressLabels>();
  readonly userClass = input("", { alias: "class" });

  /** The id of the label inside, which names the bar. */
  readonly labelId = signal<string | undefined>(undefined);

  /** The share done, from 0 to 100. */
  protected readonly percent = computed(() => {
    const share = ((this.value() - this.min()) / (this.max() - this.min() || 1)) * 100;
    return Math.min(100, Math.max(0, share));
  });
  /** The share done, as the reader's language writes it: "35%". */
  readonly valueLabel = computed(() =>
    this.labels().value.replace("{value}", String(Math.round(this.percent()))),
  );

  protected readonly classes = computed(() =>
    cn("group/progress grid gap-1.5", this.userClass()),
  );
}

/** The bar's name, inside it: `<span appProgressLabel>`. */
@Directive({
  selector: "[appProgressLabel]",
  host: {
    "data-slot": "progress-label",
    "[id]": "id",
    "[class]": "classes()",
  },
})
class ProgressLabel {
  readonly userClass = input("", { alias: "class" });

  protected readonly id = uniqueId("progress-label");
  protected readonly classes = computed(() => cn("text-sm font-medium", this.userClass()));

  constructor() {
    const progress = inject(Progress);
    progress.labelId.set(this.id);
    inject(DestroyRef).onDestroy(() => progress.labelId.set(undefined));
  }
}

/** The share done, written inside the bar: "35%". */
@Component({
  selector: "app-progress-value",
  host: {
    "data-slot": "progress-value",
    "[class]": "classes()",
  },
  template: `{{ progress.valueLabel() }}`,
})
class ProgressValue {
  readonly userClass = input("", { alias: "class" });

  protected readonly progress = inject(Progress);
  protected readonly classes = computed(() =>
    cn("text-sm text-muted-foreground tabular-nums", this.userClass()),
  );
}

/**
 * A ring that fills with `value`, from 0 to 100; with `value` null, an arc
 * that turns. Drawn for the eye unless it is given a `label`: the text
 * beside it usually says the same.
 */
@Component({
  selector: "svg[appProgressRing]",
  host: {
    "data-slot": "progress-ring",
    fill: "none",
    "[attr.width]": "size()",
    "[attr.height]": "size()",
    "[attr.viewBox]": "'0 0 ' + size() + ' ' + size()",
    "[attr.aria-hidden]": "label() === undefined ? 'true' : null",
    "[attr.role]": "label() === undefined ? null : 'progressbar'",
    "[attr.aria-label]": "label()",
    "[attr.aria-valuemin]": "label() === undefined ? null : 0",
    "[attr.aria-valuemax]": "label() === undefined ? null : 100",
    "[attr.aria-valuenow]": "label() === undefined || value() === null ? null : percent()",
    "[class]": "classes()",
  },
  template: `
    <svg:circle
      [attr.cx]="size() / 2"
      [attr.cy]="size() / 2"
      [attr.r]="radius()"
      stroke="currentColor"
      [attr.stroke-width]="strokeWidth()"
      class="opacity-20"
    />
    <svg:circle
      [attr.cx]="size() / 2"
      [attr.cy]="size() / 2"
      [attr.r]="radius()"
      stroke="currentColor"
      [attr.stroke-width]="strokeWidth()"
      stroke-linecap="round"
      pathLength="1"
      stroke-dasharray="1"
      [attr.stroke-dashoffset]="1 - share()"
      class="transition-[stroke-dashoffset] duration-500 ease-out"
    />
  `,
})
class ProgressRing {
  /** From 0 to 100, or null while the end is unknown. */
  readonly value = input.required<number | null>();
  readonly size = input(16);
  readonly strokeWidth = input(2);
  /** What a screen reader says for it; without one, the ring is decoration. */
  readonly label = input<string>();
  readonly userClass = input("", { alias: "class" });

  protected readonly radius = computed(() => (this.size() - this.strokeWidth()) / 2);
  /** The part of the ring drawn, from 0 to 1. */
  protected readonly share = computed(() => {
    const value = this.value();
    return value === null ? 0.28 : Math.min(Math.max(value, 0), 100) / 100;
  });
  protected readonly percent = computed(() => Math.round(this.share() * 100));

  protected readonly classes = computed(() =>
    cn("shrink-0 -rotate-90", this.value() === null && "animate-spin", this.userClass()),
  );
}

export { Progress, ProgressLabel, ProgressRing, ProgressValue };
