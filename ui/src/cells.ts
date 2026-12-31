import type { Block } from "./api";
import { partOfBlocks, type CategoryTotal, type Part } from "./parts";
import { MINUTE, type Range } from "./time";
import { fitTo } from "./view";

const QUARTER = 15 * MINUTE;

/** One square of the pattern. */
export interface Cell extends Range {
  /** How full it is, from 0 to 1. */
  strength: number;
}

function cut({ start, end }: Range, length: number): Range[] {
  return Array.from({ length: Math.ceil((end - start) / length) }, (_, index) => ({
    start: start + index * length,
    end: Math.min(start + (index + 1) * length, end),
  }));
}

/** Returns one row per category for the active hours of a day, in quarters of an hour. */
export function cellsOfDay(blocks: Block[], day: Range, totals: CategoryTotal[]): Cell[][] {
  const quarters = cut(fitTo(blocks, day), QUARTER).map((range) => partOfBlocks(blocks, range));
  return totals.map(({ id }) =>
    quarters.map(({ start, end, categories }) => {
      const total = categories.find((category) => category.id === id)?.total ?? 0;
      return { start, end, strength: total / (end - start) };
    }),
  );
}

/** Returns one row per category and one square per day or month. */
export function cellsOfParts(parts: Part[], totals: CategoryTotal[]): Cell[][] {
  const most = Math.max(
    ...parts.flatMap(({ categories }) => categories.map(({ total }) => total)),
    1,
  );
  return totals.map(({ id }) =>
    parts.map(({ start, end, categories }) => ({
      start,
      end,
      strength: (categories.find((category) => category.id === id)?.total ?? 0) / most,
    })),
  );
}
