/** Milliseconds in one minute. */
export const MINUTE = 60_000;

/** Milliseconds in one hour. */
export const HOUR = 60 * MINUTE;

/** A stretch of time in UTC milliseconds. */
export interface Range {
  start: number;
  end: number;
}

/** Returns the local day that contains a moment, moved by some days. */
export function dayRange(moment: number, moveDays = 0): Range {
  const date = new Date(moment);
  const midnight = (days: number) =>
    new Date(date.getFullYear(), date.getMonth(), date.getDate() + days).getTime();
  return { start: midnight(moveDays), end: midnight(moveDays + 1) };
}

/** The lengths of time that totals can be shown for. */
export const PERIODS = ["day", "week", "month", "year"] as const;

/** One length of time that totals can be shown for. */
export type Period = (typeof PERIODS)[number];

/** Returns the local day, week, month or year that contains a moment, moved by some of them. */
export function periodRange(moment: number, period: Period, move = 0): Range {
  const date = new Date(moment);
  if (period === "year") {
    const first = (years: number) => new Date(date.getFullYear() + years, 0, 1).getTime();
    return { start: first(move), end: first(move + 1) };
  }
  if (period === "month") {
    const first = (months: number) =>
      new Date(date.getFullYear(), date.getMonth() + months, 1).getTime();
    return { start: first(move), end: first(move + 1) };
  }
  if (period === "day") return dayRange(moment, move);
  const daysSinceMonday = (date.getDay() + 6) % 7;
  const monday = move * 7 - daysSinceMonday;
  return { start: dayRange(moment, monday).start, end: dayRange(moment, monday + 6).end };
}

function isPastYear(moment: number): boolean {
  return new Date(moment).getFullYear() < new Date().getFullYear();
}

function writeDate(moment: number, options: Intl.DateTimeFormatOptions, withYear: boolean): string {
  return new Date(moment).toLocaleDateString("en-US", {
    ...options,
    ...(withYear && { year: "numeric" }),
  });
}

/**
 * Writes a period like `Monday, January 5`, `Jan 5 – 11` or `2026`. Days and
 * weeks of past years also have the year.
 */
export function describePeriod({ start, end }: Range, period: Period): string {
  if (period === "year") return String(new Date(start).getFullYear());
  if (period === "month") return writeDate(start, { month: "long" }, true);
  if (period === "day") {
    return writeDate(start, { weekday: "long", month: "long", day: "numeric" }, isPastYear(start));
  }
  const last = new Date(end - 1);
  const first = new Date(start);
  const isSameYear = first.getFullYear() === last.getFullYear();
  const withYear = isPastYear(start);
  const from = writeDate(start, { month: "short", day: "numeric" }, withYear && !isSameYear);
  const isSameMonth = first.getMonth() === last.getMonth();
  const year = withYear ? `, ${String(last.getFullYear())}` : "";
  const to = isSameMonth
    ? String(last.getDate())
    : writeDate(end - 1, { month: "short", day: "numeric" }, false);
  return `${from} – ${to}${year}`;
}

/** Writes a local day like `2026-01-31`, the format of date inputs. */
export function toDateInput(moment: number): string {
  const date = new Date(moment);
  const two = (value: number) => String(value).padStart(2, "0");
  return `${String(date.getFullYear())}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

/** Reads the value of a date input as the start of that local day, or null if it is empty. */
export function fromDateInput(value: string): number | null {
  const [year, month, day] = value.split("-").map(Number);
  return year && month && day ? new Date(year, month - 1, day).getTime() : null;
}

/** Writes a local time like `09:05`, with seconds if asked. */
export function formatTime(moment: number, withSeconds = false): string {
  return new Date(moment).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    ...(withSeconds && { second: "2-digit" }),
  });
}

/** Writes a moment like `Jan 5, 09:05`, with the year if it is a past one. */
export function formatMoment(moment: number): string {
  const day = writeDate(moment, { month: "short", day: "numeric" }, isPastYear(moment));
  return `${day}, ${formatTime(moment)}`;
}

/**
 * Reads a local time like `09:05:30` of a day, or returns null if it is not complete.
 * @param isEnd - Midnight means the end of the day, not its start.
 */
export function readTime(day: Range, text: string, isEnd = false): number | null {
  const [hours, minutes, seconds = 0] = text.split(":").map(Number);
  if (text === "" || hours === undefined || minutes === undefined) return null;
  if (isEnd && hours + minutes + seconds === 0) return day.end;
  return new Date(day.start).setHours(hours, minutes, seconds);
}

/** Writes a duration like `1h 5m`, `5m 10s` or `10s`. */
export function formatDuration(ms: number): string {
  const seconds = Math.round(ms / 1000);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (hours > 0) return `${String(hours)}h ${String(minutes)}m`;
  if (minutes > 0) return `${String(minutes)}m ${String(seconds % 60)}s`;
  return `${String(seconds)}s`;
}

const TICK_STEPS = [1, 2, 5, 10, 15, 30, 60, 120, 180, 240].map((minutes) => minutes * MINUTE);

/** Picks round local times inside a range, at most `most` of them. */
export function ticks(range: Range, most: number): number[] {
  const length = range.end - range.start;
  const step = TICK_STEPS.find((candidate) => length / candidate <= most) ?? 6 * HOUR;
  const midnight = dayRange(range.start).start;
  const first = midnight + Math.ceil((range.start - midnight) / step) * step;
  const count = Math.max(0, Math.floor((range.end - first) / step) + 1);
  return Array.from({ length: count }, (_, index) => first + index * step);
}
