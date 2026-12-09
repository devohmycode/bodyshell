// Days without a time or a time zone, for calendars and date pickers: a day
// is written "2026-12-04". Here are the steps by days and months, the weeks
// a month shows, the first day of the week of a language, what the keys of a
// calendar move, the usual ranges (last 7 days, this month), and names
// written by Intl. Pure: no DOM, no React.

/** A day as "2026-12-04": no time, no time zone. Two days compare as their texts do. */
export type IsoDate = string;

/** A stretch of days, both ends included. */
export interface DateRange {
  readonly start: IsoDate;
  readonly end: IsoDate;
}

/** What a key moves the day of a calendar by. */
export type DayMove =
  | "previousDay"
  | "nextDay"
  | "previousWeek"
  | "nextWeek"
  | "weekStart"
  | "weekEnd"
  | "previousMonth"
  | "nextMonth"
  | "previousYear"
  | "nextYear";

/** The usual ranges a period picker offers. */
export type RangePreset =
  | "today"
  | "yesterday"
  | "last7Days"
  | "last30Days"
  | "thisWeek"
  | "thisMonth"
  | "lastMonth"
  | "thisYear";

const pad = (value: number, size = 2) => String(value).padStart(size, "0");

// A day as UTC midnight: steps by days then never meet a change of hour.
function toUtc(date: IsoDate): Date {
  const [year = 1970, month = 1, day = 1] = date.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

const fromUtc = (date: Date): IsoDate =>
  `${pad(date.getUTCFullYear(), 4)}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;

/** True for a day that exists, written "yyyy-mm-dd". */
export function isIsoDate(value: unknown): value is IsoDate {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && fromUtc(toUtc(value)) === value;
}

/** The day of a year, a month from 1 to 12 and a day; a day past the end of the month goes on into the next. */
export function isoDate(year: number, month: number, day: number): IsoDate {
  return fromUtc(new Date(Date.UTC(year, month - 1, day)));
}

/** The day it is, where the user is. */
export function today(now: Date = new Date()): IsoDate {
  return `${pad(now.getFullYear(), 4)}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function addDays(date: IsoDate, days: number): IsoDate {
  const moved = toUtc(date);
  moved.setUTCDate(moved.getUTCDate() + days);
  return fromUtc(moved);
}

/** The same day `months` later, or the last day of that month when it is shorter. */
export function addMonths(date: IsoDate, months: number): IsoDate {
  const moved = toUtc(date);
  const day = moved.getUTCDate();
  moved.setUTCDate(1);
  moved.setUTCMonth(moved.getUTCMonth() + months);
  const last = new Date(Date.UTC(moved.getUTCFullYear(), moved.getUTCMonth() + 1, 0)).getUTCDate();
  moved.setUTCDate(Math.min(day, last));
  return fromUtc(moved);
}

export const startOfMonth = (date: IsoDate): IsoDate => `${date.slice(0, 8)}01`;
export const endOfMonth = (date: IsoDate): IsoDate => addDays(addMonths(startOfMonth(date), 1), -1);
export const sameMonth = (a: IsoDate, b: IsoDate): boolean => a.slice(0, 7) === b.slice(0, 7);

/** The day of the week: 0 is Sunday, 6 is Saturday. */
export const weekday = (date: IsoDate): number => toUtc(date).getUTCDay();

/** The first day of the week `date` is in, for a week that starts on `firstDay` (0 is Sunday). */
export function startOfWeek(date: IsoDate, firstDay: number): IsoDate {
  return addDays(date, -((weekday(date) - firstDay + 7) % 7));
}

export const endOfWeek = (date: IsoDate, firstDay: number): IsoDate => addDays(startOfWeek(date, firstDay), 6);

/** How many days from `from` to `to`: negative when `to` comes first. */
export function daysBetween(from: IsoDate, to: IsoDate): number {
  return Math.round((toUtc(to).getTime() - toUtc(from).getTime()) / 86_400_000);
}

/** The day kept between `min` and `max`, when they are given. */
export function clampDate(date: IsoDate, min?: IsoDate, max?: IsoDate): IsoDate {
  if (min !== undefined && date < min) return min;
  return max !== undefined && date > max ? max : date;
}

/** The range between two days, whichever comes first. */
export function orderedRange(a: IsoDate, b: IsoDate): DateRange {
  return a <= b ? { start: a, end: b } : { start: b, end: a };
}

export const inRange = (date: IsoDate, range: DateRange): boolean => date >= range.start && date <= range.end;

// Where no week data is to be had: the regions whose week starts on Sunday or on Saturday; elsewhere, Monday.
const SUNDAY_FIRST = new Set(
  "AG AS BD BR BS BT BW BZ CA CO DM DO ET GT GU HK HN ID IL IN JM JP KE KH KR LA MH MM MO MT MX MZ NI NP PA PE PH PK PR PT PY SA SG SV TH TT TW UM US VE VI WS YE ZA ZW".split(
    " ",
  ),
);
const SATURDAY_FIRST = new Set("AE AF BH DJ DZ EG IQ IR JO KW LY OM QA SD SY".split(" "));

/** The day a week starts on where a language is spoken: 0 is Sunday, 1 Monday, 6 Saturday. */
export function firstDayOfWeek(locale?: string): number {
  try {
    const language = new Intl.Locale(locale ?? new Intl.DateTimeFormat().resolvedOptions().locale) as Intl.Locale & {
      readonly getWeekInfo?: () => { readonly firstDay: number };
      readonly weekInfo?: { readonly firstDay: number };
    };
    const info = language.getWeekInfo?.() ?? language.weekInfo;
    if (info !== undefined) return info.firstDay % 7;
    const region = language.maximize().region ?? "";
    return SUNDAY_FIRST.has(region) ? 0 : SATURDAY_FIRST.has(region) ? 6 : 1;
  } catch {
    return 1;
  }
}

/** The six weeks a month shows, whole: its days and those of the months beside it that fill them. */
export function monthGrid(month: IsoDate, firstDay: number): IsoDate[][] {
  const first = startOfWeek(startOfMonth(month), firstDay);
  return Array.from({ length: 6 }, (_, week) => Array.from({ length: 7 }, (_, day) => addDays(first, week * 7 + day)));
}

/** The move a key asks of the day of a calendar: the arrows, Home and End, Page Up and Page Down (a year with Shift). */
export function dayMoveOf(key: string, shift = false): DayMove | undefined {
  switch (key) {
    case "ArrowLeft":
      return "previousDay";
    case "ArrowRight":
      return "nextDay";
    case "ArrowUp":
      return "previousWeek";
    case "ArrowDown":
      return "nextWeek";
    case "Home":
      return "weekStart";
    case "End":
      return "weekEnd";
    case "PageUp":
      return shift ? "previousYear" : "previousMonth";
    case "PageDown":
      return shift ? "nextYear" : "nextMonth";
    default:
      return undefined;
  }
}

/** The day a move leads to. */
export function moveDay(date: IsoDate, move: DayMove, firstDay: number): IsoDate {
  switch (move) {
    case "previousDay":
      return addDays(date, -1);
    case "nextDay":
      return addDays(date, 1);
    case "previousWeek":
      return addDays(date, -7);
    case "nextWeek":
      return addDays(date, 7);
    case "weekStart":
      return startOfWeek(date, firstDay);
    case "weekEnd":
      return endOfWeek(date, firstDay);
    case "previousMonth":
      return addMonths(date, -1);
    case "nextMonth":
      return addMonths(date, 1);
    case "previousYear":
      return addMonths(date, -12);
    case "nextYear":
      return addMonths(date, 12);
  }
}

/** One of the usual ranges, counted from `day`: "last7Days" ends on it and holds seven days. */
export function presetRange(preset: RangePreset, day: IsoDate, firstDay: number): DateRange {
  switch (preset) {
    case "today":
      return { start: day, end: day };
    case "yesterday":
      return { start: addDays(day, -1), end: addDays(day, -1) };
    case "last7Days":
      return { start: addDays(day, -6), end: day };
    case "last30Days":
      return { start: addDays(day, -29), end: day };
    case "thisWeek":
      return { start: startOfWeek(day, firstDay), end: endOfWeek(day, firstDay) };
    case "thisMonth":
      return { start: startOfMonth(day), end: endOfMonth(day) };
    case "lastMonth":
      return { start: startOfMonth(addMonths(day, -1)), end: endOfMonth(addMonths(day, -1)) };
    case "thisYear":
      return { start: `${day.slice(0, 4)}-01-01`, end: `${day.slice(0, 4)}-12-31` };
  }
}

const utc = (options: Intl.DateTimeFormatOptions): Intl.DateTimeFormatOptions => ({ ...options, timeZone: "UTC" });

/** A day as a language writes it: "Dec 4, 2026", "4 déc. 2026". */
export function formatDate(
  date: IsoDate,
  locale?: string,
  options: Intl.DateTimeFormatOptions = { dateStyle: "medium" },
): string {
  return new Intl.DateTimeFormat(locale, utc(options)).format(toUtc(date));
}

/** A range as a language writes it, what its ends share said once: "Dec 1 – 4, 2026". */
export function formatDateRange(
  range: DateRange,
  locale?: string,
  options: Intl.DateTimeFormatOptions = { dateStyle: "medium" },
): string {
  if (range.start === range.end) return formatDate(range.start, locale, options);
  return new Intl.DateTimeFormat(locale, utc(options)).formatRange(toUtc(range.start), toUtc(range.end));
}

/** The month and the year as a heading: "December 2026", "Décembre 2026". */
export function monthLabel(month: IsoDate, locale?: string): string {
  const label = formatDate(month, locale, { month: "long", year: "numeric" });
  return label.charAt(0).toLocaleUpperCase(locale) + label.slice(1);
}

/** The names of the seven days, from the first day of the week: "Mon" (short), "M" (narrow) or "Monday" (long). */
export function weekdayNames(
  locale: string | undefined,
  firstDay: number,
  width: "long" | "short" | "narrow" = "short",
): string[] {
  // 1 January 2023 was a Sunday.
  return Array.from({ length: 7 }, (_, day) =>
    formatDate(isoDate(2023, 1, 1 + ((firstDay + day) % 7)), locale, { weekday: width }),
  );
}
