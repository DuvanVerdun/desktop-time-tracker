import type { Block } from "./api";
import type { Calendar } from "./calendar";
import { dayRange, HOUR, MINUTE, periodRange, type Period, type Range } from "./time";

const SHORTEST_BREAK = 5 * MINUTE;

/** The active time of one category. */
export interface CategoryTotal {
  id: number;
  total: number;
}

/** One piece of a period, such as an hour of a day, with its active time. */
export interface Part extends Range {
  total: number;
  /** In the order of their ids, with "Other" at the end, so colors never change places. */
  categories: CategoryTotal[];
}

/** Cuts a day into hours, a week or month into days, and a year into months. */
export function splitPeriod(range: Range, period: Period, calendar: Calendar): Range[] {
  const parts: Range[] = [];
  let part = { start: range.start, end: range.start };
  while (part.end < range.end) {
    if (period === "day") {
      part = { start: part.end, end: Math.min(part.end + HOUR, range.end) };
    } else {
      part =
        period === "year"
          ? periodRange(part.end, "month", 0, calendar)
          : dayRange(part.end, 0, calendar);
    }
    parts.push(part);
  }
  return parts;
}

/** Puts totals in the order of their ids, with "Other" at the end. */
export function inFixedOrder(totals: CategoryTotal[]): CategoryTotal[] {
  return totals.toSorted((a, b) => (a.id || Infinity) - (b.id || Infinity));
}

/** Makes a part from the totals of its categories. */
export function toPart(range: Range, categories: CategoryTotal[]): Part {
  return {
    ...range,
    categories: inFixedOrder(categories),
    total: categories.reduce((sum, { total }) => sum + total, 0),
  };
}

/** Adds up the active time of the blocks inside a range. */
export function partOfBlocks(blocks: Block[], range: Range): Part {
  const totals = new Map<number, number>();
  for (const { start, end, window, category } of blocks) {
    const inside = Math.min(end, range.end) - Math.max(start, range.start);
    if (window && inside > 0) totals.set(category, (totals.get(category) ?? 0) + inside);
  }
  return toPart(
    range,
    [...totals].map(([id, total]) => ({ id, total })),
  );
}

/** Active blocks with no real break between them. */
export interface Stretch extends Range {
  active: number;
}

/** Joins active blocks that are less than 5 minutes apart. */
export function toStretches(blocks: Block[]): Stretch[] {
  const stretches: Stretch[] = [];
  for (const { start, end, window } of blocks) {
    if (!window) continue;
    const last = stretches.at(-1);
    if (last && start - last.end < SHORTEST_BREAK) {
      last.end = Math.max(last.end, end);
      last.active += end - start;
    } else {
      stretches.push({ start, end, active: end - start });
    }
  }
  return stretches;
}
