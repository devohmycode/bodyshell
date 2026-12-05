// What is left of an allowance, when it comes back and the way to get
// more. The count and the bar turn amber near the limit and red once
// nothing is left. The numbers are the application's: the banner counts
// nothing down by itself. After the Quota banner of assistant-ui (MIT).
import { cn } from "cn";

import { Button } from "./button.tsx";

interface QuotaBannerLabels {
  /** What is left, in a sentence: "18 messages restants". */
  readonly left: (count: number) => string;
  /** What is spent, in a sentence: "32 of 50 used". */
  readonly used: (used: number, limit: number) => string;
  /** When it comes back: "Back in 3h 12m". */
  readonly resets: (when: string) => string;
  /** What the bar measures. */
  readonly meter: string;
}

type QuotaTone = "calm" | "tight" | "spent";

const TONE_TEXT: Readonly<Record<QuotaTone, string>> = {
  calm: "",
  tight: "text-[color-mix(in_oklch,var(--warning),var(--foreground)_35%)]",
  spent: "text-[color-mix(in_oklch,var(--destructive),var(--foreground)_25%)]",
};

const TONE_FILL: Readonly<Record<QuotaTone, string>> = {
  calm: "bg-primary",
  tight: "bg-warning",
  spent: "bg-destructive",
};

function QuotaBanner({
  used,
  limit,
  resetsIn,
  warnAt = 0.9,
  action,
  onAction,
  labels,
  className,
}: {
  readonly used: number;
  readonly limit: number;
  /** The time before the allowance comes back, written out: "3h 12m". */
  readonly resetsIn?: string;
  /** Share of the limit from which the banner warns. */
  readonly warnAt?: number;
  /** The button's text: "Upgrade to Pro". Without it, no button. */
  readonly action?: string;
  readonly onAction?: () => void;
  readonly labels: QuotaBannerLabels;
  readonly className?: string;
}) {
  const left = Math.max(limit - used, 0);
  const share = limit > 0 ? Math.min(Math.max(used / limit, 0), 1) : 0;
  const tone: QuotaTone = limit > 0 && left === 0 ? "spent" : share >= warnAt ? "tight" : "calm";
  return (
    <div
      data-slot="quota-banner"
      data-tone={tone}
      className={cn("grid gap-2 rounded-xl border bg-card px-3.5 py-3 text-sm", className)}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
        <span className={cn("font-medium", TONE_TEXT[tone])}>{labels.left(left)}</span>
        {resetsIn !== undefined && (
          <span className="text-xs text-muted-foreground tabular-nums">{labels.resets(resetsIn)}</span>
        )}
      </div>
      <div
        role="meter"
        aria-label={labels.meter}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(share * 100)}
        aria-valuetext={labels.used(used, limit)}
        className="h-1.5 overflow-hidden rounded-full bg-muted"
      >
        <div
          style={{ width: `${share * 100}%` }}
          className={cn("h-full rounded-full transition-[width] duration-300 ease-out", TONE_FILL[tone])}
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-muted-foreground tabular-nums">{labels.used(used, limit)}</span>
        {action !== undefined && (
          <Button size="xs" variant={tone === "calm" ? "outline" : "default"} onClick={onAction}>
            {action}
          </Button>
        )}
      </div>
    </div>
  );
}

export { QuotaBanner, type QuotaBannerLabels };
