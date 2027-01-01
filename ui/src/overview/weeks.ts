import type { Calendar } from "../model/calendar";
import { DAY, periodRange, type Range } from "../model/time";
import { joinTotals, toPart, type Part } from "./parts";

/** Joins the days of a month into weeks. The first and last one can be shorter. */
export function toWeeks(days: Part[], calendar: Calendar): Part[] {
  const weeks: Part[] = [];
  for (const day of days) {
    const last = weeks.at(-1);
    if (last && last.start >= periodRange(day.start, "week", 0, calendar).start) {
      weeks[weeks.length - 1] = toPart(
        { start: last.start, end: day.end },
        joinTotals([...last.categories, ...day.categories]),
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
  return Math.round((day.start - start) / DAY);
}
