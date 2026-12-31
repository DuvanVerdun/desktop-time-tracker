import type { Calendar } from "./calendar";
import { toPart, type Part } from "./parts";
import { periodRange, type Range } from "./time";

/** Joins the days of a month into weeks. The first and last one can be shorter. */
export function toWeeks(days: Part[], calendar: Calendar): Part[] {
  const weeks: Part[] = [];
  for (const day of days) {
    const last = weeks.at(-1);
    if (last && last.start >= periodRange(day.start, "week", 0, calendar).start) {
      const totals = new Map(last.categories.map(({ id, total }) => [id, total]));
      for (const { id, total } of day.categories) totals.set(id, (totals.get(id) ?? 0) + total);
      weeks[weeks.length - 1] = toPart(
        { start: last.start, end: day.end },
        [...totals].map(([id, total]) => ({ id, total })),
      );
    } else {
      weeks.push(day);
    }
  }
  return weeks;
}

/** Returns the column of a day in a calendar, from 0 to 6. */
export function columnOf(day: Range, calendar: Calendar): number {
  const { start } = periodRange(day.start, "week", 0, calendar);
  return Math.round((day.start - start) / (24 * 60 * 60_000));
}
