// A strip of a few days to pick one from, a week by default, under the name
// of their month, with arrows that move on by as many days. The left and
// right arrow keys pick the day before and the day after, Home and End the
// ends of the strip. Days are written "2026-12-04" (lib/dates.ts).
import { cn } from "cn";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { type KeyboardEvent, useEffect, useRef, useState } from "react";

import { Button } from "./button.tsx";
import {
  addDays,
  clampDate,
  daysBetween,
  firstDayOfWeek,
  formatDate,
  type IsoDate,
  monthLabel,
  startOfWeek,
  today as realToday,
} from "./lib/dates.ts";

export interface MiniCalendarLabels {
  /** Names the strip: "Day". */
  readonly label: string;
  /** The arrows: "Previous days", "Next days". */
  readonly previous: string;
  readonly next: string;
  /** Says that a day is today, after its date: "Friday, December 4, 2026, today". */
  readonly today: (date: string) => string;
}

function MiniCalendar({
  value,
  onValueChange,
  days = 7,
  min,
  max,
  locale,
  today,
  labels,
  className,
}: {
  readonly value: IsoDate | null;
  readonly onValueChange: (date: IsoDate) => void;
  /** How many days show: with seven, the strip is a week of the language. */
  readonly days?: number;
  /** The first and the last day that can be picked. */
  readonly min?: IsoDate;
  readonly max?: IsoDate;
  /** The language of the names and of the week's first day: the browser's when left out. */
  readonly locale?: string;
  /** The day marked as today: the real one when left out. */
  readonly today?: IsoDate;
  readonly labels: MiniCalendarLabels;
  readonly className?: string;
}) {
  const todayDay = today ?? realToday();
  const firstDay = firstDayOfWeek(locale);
  /** The strip that holds a day: its week when the strip is seven days long, else the days from it. */
  const stripOf = (day: IsoDate) => (days === 7 ? startOfWeek(day, firstDay) : day);
  const [first, setFirst] = useState(() => stripOf(value ?? todayDay));
  const [seen, setSeen] = useState(value);
  const strip = useRef<HTMLDivElement>(null);
  const wantsFocus = useRef(false);
  // A day picked outside the strip brings its own strip, in the same draw: the keyboard's focus follows it.
  if (value !== seen) {
    setSeen(value);
    const offset = value === null ? 0 : daysBetween(first, value);
    if (value !== null && (offset < 0 || offset >= Math.max(1, days))) setFirst(stripOf(value));
  }
  const shown = Array.from({ length: Math.max(1, days) }, (_, at) => addDays(first, at));
  const last = shown[shown.length - 1] ?? first;
  const allowed = (day: IsoDate) => (min === undefined || day >= min) && (max === undefined || day <= max);
  const tabbable = value !== null && shown.includes(value) ? value : shown.includes(todayDay) ? todayDay : first;

  // The day the keyboard picked takes the focus once it is drawn.
  useEffect(() => {
    if (!wantsFocus.current || value === null) return;
    const picked = strip.current?.querySelector<HTMLElement>(`[data-day="${value}"]`);
    if (picked === null || picked === undefined) return;
    wantsFocus.current = false;
    picked.focus();
  }, [value, first]);

  const onKeyDown = (event: KeyboardEvent, day: IsoDate) => {
    const next =
      event.key === "ArrowLeft" || event.key === "ArrowUp"
        ? addDays(day, -1)
        : event.key === "ArrowRight" || event.key === "ArrowDown"
          ? addDays(day, 1)
          : event.key === "Home"
            ? first
            : event.key === "End"
              ? last
              : undefined;
    if (next === undefined) return;
    event.preventDefault();
    const target = clampDate(next, min, max);
    wantsFocus.current = true;
    if (target !== value) onValueChange(target);
    else strip.current?.querySelector<HTMLElement>(`[data-day="${target}"]`)?.focus();
  };

  return (
    <div data-slot="mini-calendar" className={cn("inline-grid gap-1.5", className)}>
      <span aria-live="polite" className="px-9 text-xs font-medium text-muted-foreground">
        {monthLabel(shown[Math.floor(shown.length / 2)] ?? first, locale)}
      </span>
      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={labels.previous}
          disabled={min !== undefined && first <= min}
          onClick={() => setFirst(addDays(first, -Math.max(1, days)))}
        >
          <ChevronLeftIcon />
        </Button>
        <div ref={strip} role="radiogroup" aria-label={labels.label} className="flex gap-1">
          {shown.map((day) => {
            const full = formatDate(day, locale, { dateStyle: "full" });
            return (
              <button
                key={day}
                type="button"
                role="radio"
                data-day={day}
                aria-checked={day === value}
                aria-label={day === todayDay ? labels.today(full) : full}
                aria-disabled={allowed(day) ? undefined : true}
                data-today={day === todayDay ? "" : undefined}
                tabIndex={day === tabbable ? 0 : -1}
                onClick={() => {
                  if (allowed(day)) onValueChange(day);
                }}
                onKeyDown={(event) => onKeyDown(event, day)}
                className="flex w-10 flex-col items-center gap-0.5 rounded-lg border border-transparent py-1.5 outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 aria-checked:bg-primary aria-checked:text-primary-foreground aria-checked:hover:bg-primary aria-disabled:cursor-not-allowed aria-disabled:opacity-40 aria-disabled:hover:bg-transparent data-today:border-border"
              >
                <span className="text-[0.65rem] leading-none uppercase opacity-70">
                  {formatDate(day, locale, { weekday: "short" })}
                </span>
                <span className="text-sm leading-none font-medium tabular-nums">{Number(day.slice(8))}</span>
              </button>
            );
          })}
        </div>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={labels.next}
          disabled={max !== undefined && last >= max}
          onClick={() => setFirst(addDays(first, Math.max(1, days)))}
        >
          <ChevronRightIcon />
        </Button>
      </div>
    </div>
  );
}

export { MiniCalendar };
