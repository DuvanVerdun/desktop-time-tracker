import type { Block } from "./api";
import { placeName, placeOf } from "./apps";
import type { Range } from "./time";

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
    lane.total += block.end - block.start;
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
  return blocks.reduce((sum, block) => sum + (block.watching ? block.end - block.start : 0), 0);
}

/** Returns the category with the most time in some blocks. Null means only time away. */
export function mainCategory(blocks: Block[]): number | null {
  const totals = new Map<number, number>();
  for (const { start, end, window, category } of blocks) {
    if (window) totals.set(category, (totals.get(category) ?? 0) + end - start);
  }
  const [longest] = [...totals].sort((a, b) => b[1] - a[1]);
  return longest?.[0] ?? null;
}

/** One title inside a mark, with the time spent on it. */
export interface TitleTime {
  title: string;
  total: number;
}

/** Adds up the time per title, longest first. */
export function titleTimes(blocks: Block[]): TitleTime[] {
  const totals = new Map<string, number>();
  for (const { start, end, window } of blocks) {
    const title = window?.title ?? "";
    totals.set(title, (totals.get(title) ?? 0) + end - start);
  }
  return [...totals].map(([title, total]) => ({ title, total })).sort((a, b) => b.total - a.total);
}
