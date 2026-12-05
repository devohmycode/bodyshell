// A theme's palette at a glance, painted with its own colours.
import { For } from "solid-js";

import { t } from "../i18n/index.ts";
import type { ThemePalette } from "../theme/palette.ts";

const DOTS = ["chart1", "chart2", "chart3", "destructive"] as const;

/** A palette at a glance: a strip painted with its own colours, read as its name says. */
export function PaletteSample(props: {
  readonly palette: ThemePalette;
  /** What a screen reader says for it; empty when a name stands beside it. */
  readonly label: string;
}) {
  return (
    <div
      role={props.label === "" ? "presentation" : "img"}
      aria-label={props.label === "" ? undefined : props.label}
      class="grid grid-cols-[3rem_1fr] overflow-hidden rounded-md border text-xs"
      style={{ background: props.palette.background, color: props.palette.foreground }}
    >
      <div style={{ background: props.palette.sidebar }} />
      <div class="grid gap-1.5 p-2" aria-hidden="true">
        <span>{t().themes.sample}</span>
        <span style={{ color: props.palette.mutedForeground }}>{t().themes.sample}</span>
        <span
          class="w-fit rounded px-1.5 py-0.5"
          style={{ background: props.palette.primary, color: props.palette.primaryForeground }}
        >
          {t().themes.sample}
        </span>
        <div class="flex gap-1">
          <For each={DOTS}>
            {(role) => (
              <span class="size-3 rounded-full" style={{ background: props.palette[role] }} />
            )}
          </For>
        </div>
      </div>
    </div>
  );
}
