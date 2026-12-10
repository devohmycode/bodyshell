// A month of days to pick one from, or a range with two picks. The names,
// the first day of the week and the heading follow the language. The arrows
// move by a day or a week, Home and End go to the ends of the week, Page Up
// and Page Down change the month, and the year with Shift. Days are written
// "2026-12-04" (lib/dates.ts).
import { cn } from "cn";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { type KeyboardEvent, useEffect, useId, useRef, useState } from "react";

import { Button } from "./button.tsx";
import {
  addMonths,
  clampDate,
  type DateRange,
  dayMoveOf,
  endOfMonth,
  firstDayOfWeek,
  formatDate,
  inRange,
  type IsoDate,
  monthGrid,
  monthLabel,
  moveDay,
  orderedRange,
  sameMonth,
  startOfMonth,
  today as realToday,
  weekdayNames,
} from "./lib/dates.ts";

export interface CalendarLabels {
  readonly previousMonth: string;
  readonly nextMonth: string;
  /** Says that a day is today, after its date: "Friday, December 4, 2026, today". */
  readonly today: (date: string) => string;
}

interface CalendarShared {
  /** The month shown, by any of its days; left out, the calendar keeps it itself. */
  readonly month?: IsoDate;
  readonly onMonthChange?: (month: IsoDate) => void;
  /** The first and the last day that can be picked. */
  readonly min?: IsoDate;
  readonly max?: IsoDate;
  /** Days that cannot be picked. */
  readonly isDisabled?: (date: IsoDate) => boolean;
  /** The language of the names and of the week's first day: the browser's when left out. */
  readonly locale?: string;
  /** The day marked as today: the real one when left out. */
  readonly today?: IsoDate;
  readonly labels: CalendarLabels;
  readonly className?: string;
}

export type CalendarProps = CalendarShared &
  (
    | {
        readonly mode?: "single";
        readonly value: IsoDate | null;
        readonly onValueChange: (date: IsoDate) => void;
      }
    | {
        /** Two picks make a range: the first day, then the last, in either order. */
        readonly mode: "range";
        readonly value: DateRange | null;
        readonly onValueChange: (range: DateRange) => void;
      }
  );

const DAY =
  "size-8 rounded-md text-sm tabular-nums outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 data-outside:text-muted-foreground/60 data-today:font-semibold data-today:text-primary data-between:rounded-none data-between:bg-primary/15 data-between:text-foreground data-picked:bg-primary data-picked:text-primary-foreground data-picked:hover:bg-primary data-first:rounded-r-none data-last:rounded-l-none aria-disabled:cursor-not-allowed aria-disabled:text-muted-foreground/40 aria-disabled:line-through aria-disabled:hover:bg-transparent";

function Calendar(props: CalendarProps) {
  const { min, max, isDisabled, locale, labels, className } = props;
  const range = props.mode === "range";
  const picked: DateRange | null =
    props.mode === "range" ? props.value : props.value === null ? null : { start: props.value, end: props.value };
  const todayDay = props.today ?? realToday();
  const [ownMonth, setOwnMonth] = useState(() => startOfMonth(picked?.start ?? todayDay));
  const month = startOfMonth(props.month ?? ownMonth);
  /** The day the keyboard is on. */
  const [focused, setFocused] = useState<IsoDate | null>(null);
  /** The first pick of a range, until the second. */
  const [anchor, setAnchor] = useState<IsoDate | null>(null);
  const [hovered, setHovered] = useState<IsoDate | null>(null);
  const grid = useRef<HTMLTableElement>(null);
  const wantsFocus = useRef(false);
  const heading = useId();

  const firstDay = firstDayOfWeek(locale);
  const weeks = monthGrid(month, firstDay);
  const short = weekdayNames(locale, firstDay, "short");
  const long = weekdayNames(locale, firstDay, "long");
  // While a range is being picked, it runs from the first pick to the day under the pointer or the keyboard.
  const shownRange = anchor === null ? picked : orderedRange(anchor, hovered ?? focused ?? anchor);
  const allowed = (day: IsoDate) =>
    (min === undefined || day >= min) && (max === undefined || day <= max) && isDisabled?.(day) !== true;
  // One day takes the Tab key: the one the keyboard was on, else the picked one, today, or the first of the month.
  const inMonth = (day: IsoDate | null) => day !== null && sameMonth(day, month);
  const tabbable =
    focused !== null && inMonth(focused)
      ? focused
      : picked !== null && inMonth(picked.start)
        ? picked.start
        : inMonth(todayDay)
          ? todayDay
          : month;

  const show = (next: IsoDate) => {
    setOwnMonth(startOfMonth(next));
    props.onMonthChange?.(startOfMonth(next));
  };

  // A value set from outside comes into view.
  const start = picked?.start ?? null;
  const end = picked?.end ?? null;
  useEffect(() => {
    if (start === null || end === null) return;
    setOwnMonth((shown) => (sameMonth(start, shown) || sameMonth(end, shown) ? shown : startOfMonth(start)));
  }, [start, end]);

  // The keyboard's day takes the focus once its month is drawn.
  useEffect(() => {
    if (!wantsFocus.current || focused === null) return;
    wantsFocus.current = false;
    grid.current?.querySelector<HTMLElement>(`[data-day="${focused}"]`)?.focus();
  }, [focused, month]);

  const pick = (day: IsoDate) => {
    if (!allowed(day)) return;
    setFocused(day);
    if (!sameMonth(day, month)) show(day);
    if (props.mode !== "range") props.onValueChange(day);
    else if (anchor === null) setAnchor(day);
    else {
      setAnchor(null);
      props.onValueChange(orderedRange(anchor, day));
    }
  };

  const onKeyDown = (event: KeyboardEvent, day: IsoDate) => {
    const move = dayMoveOf(event.key, event.shiftKey);
    if (move === undefined) return;
    event.preventDefault();
    const next = clampDate(moveDay(day, move, firstDay), min, max);
    wantsFocus.current = true;
    setFocused(next);
    if (!sameMonth(next, month)) show(next);
  };

  return (
    <div data-slot="calendar" className={cn("inline-grid gap-2", className)}>
      <div className="flex items-center justify-between gap-2">
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={labels.previousMonth}
          disabled={min !== undefined && endOfMonth(addMonths(month, -1)) < min}
          onClick={() => show(addMonths(month, -1))}
        >
          <ChevronLeftIcon />
        </Button>
        <span id={heading} aria-live="polite" className="text-sm font-medium">
          {monthLabel(month, locale)}
        </span>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={labels.nextMonth}
          disabled={max !== undefined && addMonths(month, 1) > max}
          onClick={() => show(addMonths(month, 1))}
        >
          <ChevronRightIcon />
        </Button>
      </div>
      <table
        ref={grid}
        role="grid"
        aria-labelledby={heading}
        aria-multiselectable={range ? true : undefined}
        className="border-collapse"
      >
        <thead>
          <tr>
            {short.map((name, at) => (
              <th key={name} scope="col" abbr={long[at]} className="size-8 text-xs font-normal text-muted-foreground">
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody onMouseLeave={() => setHovered(null)}>
          {weeks.map((week) => (
            <tr key={week[0]}>
              {week.map((day) => {
                const isFirst = shownRange !== null && day === shownRange.start;
                const isLast = shownRange !== null && day === shownRange.end;
                const between = shownRange !== null && !isFirst && !isLast && inRange(day, shownRange);
                const full = formatDate(day, locale, { dateStyle: "full" });
                const single = isFirst && isLast;
                return (
                  <td
                    key={day}
                    role="gridcell"
                    aria-selected={isFirst || isLast || between}
                    className="p-0 py-px text-center"
                  >
                    <button
                      type="button"
                      data-day={day}
                      tabIndex={day === tabbable ? 0 : -1}
                      aria-label={day === todayDay ? labels.today(full) : full}
                      aria-current={day === todayDay ? "date" : undefined}
                      aria-disabled={allowed(day) ? undefined : true}
                      data-outside={sameMonth(day, month) ? undefined : ""}
                      // Today shows in the accent colour, which a picked day already has as its ground.
                      data-today={day === todayDay && !isFirst && !isLast ? "" : undefined}
                      data-picked={isFirst || isLast ? "" : undefined}
                      data-between={between ? "" : undefined}
                      data-first={isFirst && !single ? "" : undefined}
                      data-last={isLast && !single ? "" : undefined}
                      onClick={() => pick(day)}
                      onKeyDown={(event) => onKeyDown(event, day)}
                      onFocus={() => setFocused(day)}
                      onMouseEnter={() => setHovered(day)}
                      className={DAY}
                    >
                      {Number(day.slice(8))}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export { Calendar };
