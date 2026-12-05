// How much of an allowance is spent: a wide bar whose spent part is solid
// and whose remainder is hatched, with a mark for the expected pace and a
// tag for the time left before the allowance comes back. A card sets the
// bar beside its figure, a group gathers the cards of one provider under
// its mark. After the Quota banner and the Cost meter of assistant-ui
// (MIT), drawn for a usage panel.
import { cn } from "cn";
import { MinusIcon, RotateCwIcon, TrendingDownIcon, TrendingUpIcon } from "lucide-react";

type UsageTrend = "up" | "down" | "steady";

interface UsageBarLabels {
  /** The time left, in a sentence: "Resets in 5d 7h". */
  readonly reset: (when: string) => string;
  /** The pace mark, in a sentence: "Rythme attendu : 80 %". */
  readonly pace: (percent: number) => string;
}

interface UsageCardLabels extends UsageBarLabels {
  /** The figure as it is written: "36 %". */
  readonly percent: (percent: number) => string;
  readonly trend: Readonly<Record<UsageTrend, string>>;
}

const shareOf = (value: number, max: number): number =>
  max > 0 ? Math.min(Math.max(value / max, 0), 1) : 0;

// The bar's colour comes from `--usage-color`, which a group sets for all
// its bars; without it, the accent.
const colorStyle = (color: string | undefined): React.CSSProperties | undefined =>
  color === undefined ? undefined : ({ "--usage-color": color } as React.CSSProperties);

function UsageBar({
  value,
  max = 100,
  color,
  marker,
  reset,
  label,
  valueText,
  labels,
  className,
}: {
  /** What is spent, from 0 to `max`. */
  readonly value: number;
  readonly max?: number;
  /** Any CSS colour; by default the group's, or the accent. */
  readonly color?: string;
  /** Where the spending would stand at an even pace, from 0 to `max`. */
  readonly marker?: number;
  /** The time left before the allowance comes back, written out: "5d 7h". */
  readonly reset?: string;
  /** What the bar measures. */
  readonly label: string;
  /** The value as a sentence, when the bare figure does not say enough. */
  readonly valueText?: string;
  readonly labels: UsageBarLabels;
  readonly className?: string;
}) {
  const spent = shareOf(value, max);
  return (
    <div
      data-slot="usage-bar"
      style={colorStyle(color)}
      className={cn("relative h-7 min-w-24 overflow-hidden rounded-md", className)}
    >
      <div
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={Math.min(Math.max(value, 0), max)}
        {...(valueText === undefined ? {} : { "aria-valuetext": valueText })}
        className="absolute inset-0 bg-[color-mix(in_oklch,var(--usage-color,var(--primary))_16%,transparent)]"
      >
        <span className="absolute inset-0 bg-[repeating-linear-gradient(135deg,color-mix(in_oklch,var(--usage-color,var(--primary))_42%,transparent)_0_1.5px,transparent_1.5px_7px)]" />
        <span
          data-slot="usage-bar-fill"
          style={{ width: `${spent * 100}%` }}
          className={cn(
            // Over the card's colour, so that a translucent colour hides the hatching too.
            "absolute inset-y-0 left-0 rounded-md bg-card bg-[linear-gradient(var(--usage-color,var(--primary)),var(--usage-color,var(--primary)))] transition-[width] duration-500 ease-out",
            spent > 0 && "min-w-1.5",
          )}
        />
      </div>
      {marker !== undefined && (
        <span
          data-slot="usage-bar-marker"
          style={{ left: `${shareOf(marker, max) * 100}%` }}
          className="absolute inset-y-0.5 w-0.5 -translate-x-1/2 rounded-full bg-foreground"
        >
          <span className="sr-only">{labels.pace(Math.round(shareOf(marker, max) * 100))}</span>
        </span>
      )}
      {reset !== undefined && (
        <span
          data-slot="usage-bar-reset"
          className="absolute top-1/2 right-1 flex -translate-y-1/2 items-center gap-1 rounded-sm bg-background/85 px-1.5 py-1 text-[0.7rem] leading-none font-semibold tabular-nums"
        >
          <RotateCwIcon aria-hidden className="size-3" />
          <span aria-hidden>{reset}</span>
          <span className="sr-only">{labels.reset(reset)}</span>
        </span>
      )}
    </div>
  );
}

function TrendSign({ trend, label }: { readonly trend: UsageTrend; readonly label: string }) {
  const Icon = trend === "up" ? TrendingUpIcon : trend === "down" ? TrendingDownIcon : MinusIcon;
  return (
    <span data-slot="usage-trend" data-trend={trend} title={label} className="self-center text-muted-foreground">
      <Icon aria-hidden className="size-3.5" />
      <span className="sr-only">{label}</span>
    </span>
  );
}

/** One allowance: its name and its figure, then its bar. */
function UsageCard({
  label,
  value,
  max = 100,
  caption,
  trend,
  color,
  marker,
  reset,
  labels,
  className,
}: {
  /** Which allowance: "Hebdomadaire", "Session"… */
  readonly label: string;
  readonly value: number;
  readonly max?: number;
  /** The word after the figure: "used". */
  readonly caption?: string;
  /** Which way the spending goes. */
  readonly trend?: UsageTrend;
  readonly color?: string;
  readonly marker?: number;
  readonly reset?: string;
  readonly labels: UsageCardLabels;
  readonly className?: string;
}) {
  const figure = labels.percent(Math.round(shareOf(value, max) * 100));
  return (
    <div
      data-slot="usage-card"
      style={colorStyle(color)}
      className={cn("@container rounded-xl border bg-card px-4 py-3", className)}
    >
      <div className="grid grid-cols-[minmax(0,1fr)] items-center gap-x-5 gap-y-2.5 @md:grid-cols-[minmax(0,13rem)_minmax(0,1fr)]">
        <div className="grid gap-1">
          <span className="text-sm leading-tight font-semibold">{label}</span>
          <span className="flex items-baseline gap-1.5">
            <span className="text-2xl leading-none font-semibold tabular-nums">{figure}</span>
            {caption !== undefined && <span className="text-xs text-muted-foreground">{caption}</span>}
            {trend !== undefined && <TrendSign trend={trend} label={labels.trend[trend]} />}
          </span>
        </div>
        <UsageBar
          value={value}
          max={max}
          label={label}
          valueText={caption === undefined ? figure : `${figure} ${caption}`}
          labels={labels}
          {...(marker === undefined ? {} : { marker })}
          {...(reset === undefined ? {} : { reset })}
        />
      </div>
    </div>
  );
}

/** The allowances of one provider, under its colour, its mark and its name. */
function UsageGroup({
  name,
  icon,
  color,
  action,
  className,
  children,
}: {
  readonly name: string;
  /** The provider's mark: a `ProviderIcon`, any icon. */
  readonly icon?: React.ReactNode;
  /** The colour of the dot and of every bar of the group. */
  readonly color?: string;
  /** A control at the end of the heading: a handle, a menu. */
  readonly action?: React.ReactNode;
  readonly className?: string;
  readonly children: React.ReactNode;
}) {
  return (
    <section data-slot="usage-group" style={colorStyle(color)} className={cn("grid gap-2", className)}>
      <header className="flex min-h-6 items-center gap-2">
        <span aria-hidden className="size-2 shrink-0 rounded-[3px] bg-[color:var(--usage-color,var(--primary))]" />
        {icon !== undefined && <span className="flex shrink-0 items-center [&_svg]:size-4">{icon}</span>}
        <h3 className="min-w-0 flex-1 truncate text-sm font-semibold">{name}</h3>
        {action}
      </header>
      <div className="grid gap-2">{children}</div>
    </section>
  );
}

export {
  UsageBar,
  type UsageBarLabels,
  UsageCard,
  type UsageCardLabels,
  UsageGroup,
  type UsageTrend,
};
