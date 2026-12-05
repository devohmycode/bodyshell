// A theme's palette at a glance, painted with its own colours.
import type { ThemePalette } from "../theme/palette.ts";

/** A palette at a glance: a strip painted with its own colours, read as its name says. */
export function PaletteSample({
  palette,
  label,
}: {
  readonly palette: ThemePalette;
  readonly label: string;
}) {
  return (
    <div
      role="img"
      aria-label={label}
      className="grid grid-cols-[3rem_1fr] overflow-hidden rounded-md border text-xs"
      style={{ background: palette.background, color: palette.foreground }}
    >
      <div style={{ background: palette.sidebar }} />
      <div className="grid gap-1.5 p-2">
        <span>Aa</span>
        <span style={{ color: palette.mutedForeground }}>Aa</span>
        <span
          className="w-fit rounded px-1.5 py-0.5"
          style={{ background: palette.primary, color: palette.primaryForeground }}
        >
          Aa
        </span>
        <div className="flex gap-1" aria-hidden>
          {(["chart1", "chart2", "chart3", "destructive"] as const).map((role) => (
            <span
              key={role}
              className="size-3 rounded-full"
              style={{ background: palette[role] }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
