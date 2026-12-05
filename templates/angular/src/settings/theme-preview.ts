// A theme's palette at a glance, painted with its own colours.
import { Component, input } from "@angular/core";

import { t } from "../i18n/index";
import type { ThemePalette } from "../theme/palette";

const DOTS = ["chart1", "chart2", "chart3", "destructive"] as const;

/** A palette at a glance: a strip painted with its own colours, read as its name says. */
@Component({
  selector: "app-palette-sample",
  host: {
    class: "grid grid-cols-[3rem_1fr] overflow-hidden rounded-md border text-xs",
    "[attr.role]": "label() === '' ? 'presentation' : 'img'",
    "[attr.aria-label]": "label() === '' ? null : label()",
    "[style.background]": "palette().background",
    "[style.color]": "palette().foreground",
  },
  template: `
    <div [style.background]="palette().sidebar"></div>
    <div class="grid gap-1.5 p-2" aria-hidden="true">
      <span>{{ t().themes.sample }}</span>
      <span [style.color]="palette().mutedForeground">{{ t().themes.sample }}</span>
      <span
        class="w-fit rounded px-1.5 py-0.5"
        [style.background]="palette().primary"
        [style.color]="palette().primaryForeground"
        >{{ t().themes.sample }}</span
      >
      <div class="flex gap-1">
        @for (role of dots; track role) {
          <span class="size-3 rounded-full" [style.background]="palette()[role]"></span>
        }
      </div>
    </div>
  `,
})
export class PaletteSample {
  readonly palette = input.required<ThemePalette>();
  /** What a screen reader says for it; empty when a name stands beside it. */
  readonly label = input.required<string>();

  protected readonly t = t;
  protected readonly dots = DOTS;
}
