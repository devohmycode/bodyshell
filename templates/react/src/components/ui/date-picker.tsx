// A button that shows a date, or a range of dates, and opens a calendar to
// pick it. A range can come with presets beside the calendar: the usual ones
// by their name, such as "last7Days", or the application's own. The date is
// written as the language writes it; picking closes the calendar. Days are
// written "2026-12-04" (lib/dates.ts).
import { cn } from "cn";
import { CalendarIcon } from "lucide-react";
import { useRef, useState } from "react";

import { Button } from "./button.tsx";
import { Calendar, type CalendarLabels } from "./calendar.tsx";
import {
  type DateRange,
  firstDayOfWeek,
  formatDate,
  formatDateRange,
  type IsoDate,
  presetRange,
  type RangePreset,
  today as realToday,
} from "./lib/dates.ts";
import { Popover, PopoverContent, PopoverTrigger } from "./popover.tsx";

export interface DatePickerLabels extends CalendarLabels {
  /** What the button says while no day is picked: "Pick a date". */
  readonly placeholder: string;
  /** The same for a range: "Pick a period". */
  readonly rangePlaceholder: string;
  readonly clear: string;
  /** Names the list of presets. */
  readonly presets: string;
  /** The names of the usual ranges: "Last 7 days". */
  readonly preset: Readonly<Record<RangePreset, string>>;
}

/** A range of the application's own, offered beside the calendar: "This quarter". */
export interface DatePreset {
  readonly id: string;
  readonly label: string;
  readonly range: DateRange;
}

interface DatePickerShared {
  /** The first and the last day that can be picked. */
  readonly min?: IsoDate;
  readonly max?: IsoDate;
  /** Days that cannot be picked. */
  readonly isDisabled?: (date: IsoDate) => boolean;
  /** The language the date is written in: the browser's when left out. */
  readonly locale?: string;
  /** The day marked as today: the real one when left out. */
  readonly today?: IsoDate;
  /** Offers to pick nothing again. */
  readonly clearable?: boolean;
  readonly disabled?: boolean;
  readonly labels: DatePickerLabels;
  readonly className?: string;
}

export type DatePickerProps = DatePickerShared &
  (
    | {
        readonly mode?: "single";
        readonly value: IsoDate | null;
        readonly onValueChange: (date: IsoDate | null) => void;
      }
    | {
        readonly mode: "range";
        readonly value: DateRange | null;
        readonly onValueChange: (range: DateRange | null) => void;
        /** The ranges offered beside the calendar: a usual one by its name, or one of the application's own. */
        readonly presets?: ReadonlyArray<RangePreset | DatePreset>;
      }
  );

function DatePicker(props: DatePickerProps) {
  const { min, max, isDisabled, locale, today, clearable = false, disabled = false, labels, className } = props;
  const [open, setOpen] = useState(false);
  const body = useRef<HTMLDivElement>(null);
  const shared = {
    labels,
    ...(min === undefined ? {} : { min }),
    ...(max === undefined ? {} : { max }),
    ...(isDisabled === undefined ? {} : { isDisabled }),
    ...(locale === undefined ? {} : { locale }),
    ...(today === undefined ? {} : { today }),
  };
  const text =
    props.mode === "range"
      ? props.value === null
        ? labels.rangePlaceholder
        : formatDateRange(props.value, locale)
      : props.value === null
        ? labels.placeholder
        : formatDate(props.value, locale);
  // A usual range is named by the labels and counted from today.
  const presets: ReadonlyArray<DatePreset> = (props.mode === "range" ? (props.presets ?? []) : []).map((preset) =>
    typeof preset === "string"
      ? {
          id: preset,
          label: labels.preset[preset],
          range: presetRange(preset, today ?? realToday(), firstDayOfWeek(locale)),
        }
      : preset,
  );
  const clear = () => {
    props.onValueChange(null);
    setOpen(false);
  };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            variant="outline"
            className={cn("justify-start border-input font-normal dark:border-input", className)}
          />
        }
        disabled={disabled}
        data-slot="date-picker"
      >
        <CalendarIcon className="text-muted-foreground" />
        <span className={cn("tabular-nums", props.value === null && "text-muted-foreground")}>{text}</span>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-auto gap-3 p-3 sm:flex-row"
        // The focus goes to the day the calendar offers the keyboard, not to its first button.
        initialFocus={() => body.current?.querySelector<HTMLElement>('tbody [tabindex="0"]') ?? null}
      >
        {props.mode === "range" && presets.length > 0 ? (
          <div role="group" aria-label={labels.presets} className="flex flex-col gap-0.5 sm:border-r sm:pr-3">
            {presets.map((preset) => {
              const current = props.value?.start === preset.range.start && props.value.end === preset.range.end;
              return (
                <Button
                  key={preset.id}
                  variant={current ? "secondary" : "ghost"}
                  size="sm"
                  aria-pressed={current}
                  className="justify-start"
                  onClick={() => {
                    props.onValueChange(preset.range);
                    setOpen(false);
                  }}
                >
                  {preset.label}
                </Button>
              );
            })}
          </div>
        ) : null}
        <div ref={body} className="grid gap-2">
          {props.mode === "range" ? (
            <Calendar
              mode="range"
              value={props.value}
              onValueChange={(range) => {
                props.onValueChange(range);
                setOpen(false);
              }}
              {...shared}
            />
          ) : (
            <Calendar
              value={props.value}
              onValueChange={(date) => {
                props.onValueChange(date);
                setOpen(false);
              }}
              {...shared}
            />
          )}
          {clearable && props.value !== null ? (
            <Button variant="ghost" size="sm" className="justify-self-end" onClick={clear}>
              {labels.clear}
            </Button>
          ) : null}
        </div>
      </PopoverContent>
    </Popover>
  );
}

export { DatePicker };
