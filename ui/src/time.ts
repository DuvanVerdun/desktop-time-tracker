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
