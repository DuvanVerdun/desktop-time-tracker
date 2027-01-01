import type { Block } from "../api";
import type { Calendar } from "../model/calendar";
import { sum, sumBy } from "../model/sums";
import { dayRange, HOUR, periodRange, type Period, type Range } from "../model/time";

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
    total: sum(categories.map(({ total }) => total)),
  };
}

/** Joins the totals that have the same category. */
export function joinTotals(totals: CategoryTotal[]): CategoryTotal[] {
  const joined = sumBy(
    totals,
    ({ id }) => id,
    ({ total }) => total,
  );
  return [...joined].map(([id, total]) => ({ id, total }));
}

/** Adds up the active time of the blocks inside a range. */
export function partOfBlocks(blocks: Block[], range: Range): Part {
  const inside = blocks
    .filter(({ window }) => window)
    .map(({ start, end, category }) => ({
      id: category,
      total: Math.min(end, range.end) - Math.max(start, range.start),
    }))
    .filter(({ total }) => total > 0);
  return toPart(range, joinTotals(inside));
}

/** Returns the biggest totals first. */
export function longestFirst<Item extends { total: number }>(items: Item[]): Item[] {
  return items.toSorted((a, b) => b.total - a.total);
}

/** Returns the biggest total, to draw the others next to it. It is never 0. */
export function longestTotal(parts: Part[]): number {
  return Math.max(...parts.map(({ total }) => total), 1);
}
