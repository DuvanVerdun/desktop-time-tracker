import type { Block } from "./api";
import { mainCategory } from "./lanes";
import { partOfBlocks, type CategoryTotal, type Part } from "./parts";
import { MINUTE, type Range } from "./time";
import { fitTo } from "./view";

const QUARTER = 15 * MINUTE;
const HALF = 30 * MINUTE;

/** One square of the pattern. */
export interface Cell extends Range {
  category: number | null;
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
      return { start, end, category: id, strength: total / (end - start) };
    }),
  );
}

/** Returns one row per day, in half hours, for the hours that have activity on any day. */
export function cellsOfWeek(blocks: Block[], days: Range[]): Cell[][] {
  const views = days.flatMap((day) => {
    const inside = blocks.filter(({ start }) => start >= day.start && start < day.end);
    if (inside.length === 0) return [];
    const view = fitTo(inside, day);
    return { start: view.start - day.start, end: view.end - day.start };
  });
  const start = Math.min(...views.map((view) => view.start));
  const end = Math.max(...views.map((view) => view.end));
  if (views.length === 0) return days.map(() => []);
  return days.map((day) =>
    cut({ start: day.start + start, end: day.start + end }, HALF).map((range) => {
      const inside = blocks.filter((block) => block.start < range.end && block.end > range.start);
      const { total } = partOfBlocks(inside, range);
      return {
        ...range,
        category: total > 0 ? mainCategory(inside) : null,
        strength: total / (range.end - range.start),
      };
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
      category: id,
      strength: (categories.find((category) => category.id === id)?.total ?? 0) / most,
    })),
  );
}
