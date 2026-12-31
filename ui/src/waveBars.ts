import type { Block } from "./api";
import { toSessions, type Session } from "./sessions";
import { HOUR, MINUTE, type Range } from "./time";

const BAR = 5 * MINUTE;
const TALLEST_FROM = 90 * MINUTE;
const LOWEST = 0.14;
const FEWEST_HOURS = 8 * HOUR;
const DAY = 24 * HOUR;

/** One bar of the wave. */
export interface WaveBar extends Range {
  /** The activity it is a part of. Null while nothing was active. */
  run: Session | null;
  /** From 0 to 1. Longer without switching to another category is taller. */
  height: number;
}

/**
 * Returns the full hours that contain all the activity, counted from the start of each day. There
 * are at least 8, so a day that just started has room to grow.
 */
export function busyHours(blocks: Block[], days: Range[]): Range {
  let start = Infinity;
  let end = 0;
  for (const day of days) {
    const inside = blocks.filter(
      (block) => block.window && block.start >= day.start && block.start < day.end,
    );
    start = Math.min(start, ...inside.map((block) => block.start - day.start));
    end = Math.max(end, ...inside.map((block) => block.end - day.start));
  }
  if (end === 0) return { start: 0, end: DAY };
  const first = Math.min(Math.floor(start / HOUR) * HOUR, DAY - FEWEST_HOURS);
  return { start: first, end: Math.max(Math.ceil(end / HOUR) * HOUR, first + FEWEST_HOURS) };
}

/** Turns a stretch of time into bars of 5 minutes. */
export function toWave(blocks: Block[], view: Range): WaveBar[] {
  const runs = toSessions(blocks).filter(({ category }) => category !== null);
  const count = Math.ceil((view.end - view.start) / BAR);
  return Array.from({ length: count }, (_, index) => {
    const start = view.start + index * BAR;
    const middle = start + BAR / 2;
    const run = runs.find((candidate) => candidate.start <= middle && candidate.end > middle);
    if (!run) return { start, end: start + BAR, run: null, height: 0 };
    const share = Math.min((run.end - run.start) / TALLEST_FROM, 1);
    return { start, end: start + BAR, run, height: Math.max(Math.sqrt(share), LOWEST) };
  });
}
