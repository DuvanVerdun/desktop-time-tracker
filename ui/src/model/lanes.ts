import type { Block } from "../api";
import { placeName, placeOf } from "./apps";
import { biggest, sum, sumBy } from "./sums";
import { lengthOf, type Range } from "./time";

/** All the blocks of one app or website. The place is null for time away. */
export interface Lane {
  place: string | null;
  name: string;
  blocks: Block[];
  total: number;
}

/** Neighboring blocks that are shown as one. */
export interface Mark extends Range {
  blocks: Block[];
}

function placeOfBlock(block: Block): string | null {
  return block.window && placeOf(block.window);
}

/** Groups blocks by app and website, most used first, with time away at the end. */
export function toLanes(blocks: Block[]): Lane[] {
  const lanes = new Map<string | null, Lane>();
  for (const block of blocks) {
    const place = placeOfBlock(block);
    const lane = lanes.get(place) ?? {
      place,
      name: block.window ? placeName(block.window) : "Away",
      blocks: [],
      total: 0,
    };
    lane.blocks.push(block);
    lane.total += lengthOf(block);
    lanes.set(place, lane);
  }
  return [...lanes.values()].sort(
    (a, b) => Number(a.place === null) - Number(b.place === null) || b.total - a.total,
  );
}

/**
 * Joins active blocks of the same category into one mark, whatever the app.
 * @param longestGap - Blocks further apart than this, in milliseconds, are not joined.
 */
export function toRuns(blocks: Block[], longestGap: number): Mark[] {
  const runs: Mark[] = [];
  for (const block of blocks) {
    if (!block.window) continue;
    const last = runs.at(-1);
    if (
      last &&
      last.blocks[0]?.category === block.category &&
      block.start - last.end <= longestGap
    ) {
      last.blocks.push(block);
      last.end = block.end;
    } else {
      runs.push({ start: block.start, end: block.end, blocks: [block] });
    }
  }
  return runs;
}

/** Adds up the time spent watching videos. */
export function watchingTime(blocks: Block[]): number {
  return sum(blocks.filter(({ watching }) => watching).map(lengthOf));
}

/** Returns the category with the most time in some blocks. Null means only time away. */
export function mainCategory(blocks: Block[]): number | null {
  const active = blocks.filter(({ window }) => window);
  return biggest(sumBy(active, ({ category }) => category, lengthOf));
}

/** One title inside a mark, with the time spent on it. */
export interface TitleTime {
  title: string;
  total: number;
}

/** Adds up the time per title, longest first. */
export function titleTimes(blocks: Block[]): TitleTime[] {
  const totals = sumBy(blocks, ({ window }) => window?.title ?? "", lengthOf);
  return [...totals].map(([title, total]) => ({ title, total })).sort((a, b) => b.total - a.total);
}
