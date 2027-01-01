import type { Block } from "../api";
import { lengthOf, MINUTE, type Range } from "../model/time";
import { fitTo } from "../model/view";
import { partOfBlocks, type CategoryTotal, type Part } from "./parts";

const QUARTER = 15 * MINUTE;

/** One square of the pattern. */
export interface Cell extends Range {
  /** How full it is, from 0 to 1. */
  strength: number;
}

function cut(range: Range, length: number): Range[] {
  const { start, end } = range;
  return Array.from({ length: Math.ceil(lengthOf(range) / length) }, (_, index) => ({
    start: start + index * length,
    end: Math.min(start + (index + 1) * length, end),
  }));
}

function totalOf(part: Part, category: number): number {
  return part.categories.find(({ id }) => id === category)?.total ?? 0;
}

/** Returns one row per category for the active hours of a day, in quarters of an hour. */
export function cellsOfDay(blocks: Block[], day: Range, totals: CategoryTotal[]): Cell[][] {
  const quarters = cut(fitTo(blocks, day), QUARTER).map((range) => partOfBlocks(blocks, range));
  return totals.map(({ id }) =>
    quarters.map((quarter) => ({
      start: quarter.start,
      end: quarter.end,
      strength: totalOf(quarter, id) / lengthOf(quarter),
    })),
  );
}

/** Returns one row per category and one square per day or month. */
export function cellsOfParts(parts: Part[], totals: CategoryTotal[]): Cell[][] {
  const most = Math.max(
    ...parts.flatMap(({ categories }) => categories.map(({ total }) => total)),
    1,
  );
  return totals.map(({ id }) =>
    parts.map((part) => ({
      start: part.start,
      end: part.end,
      strength: totalOf(part, id) / most,
    })),
  );
}
