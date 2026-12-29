import { HOUR, MINUTE, type Range } from "./time";
import type { Block } from "./api";

const SHORTEST_VIEW = 2 * MINUTE;

function keepInside(start: number, length: number, limits: Range): Range {
  const fitting = Math.min(length, limits.end - limits.start);
  const moved = Math.min(Math.max(start, limits.start), limits.end - fitting);
  return { start: moved, end: moved + fitting };
}

/** Zooms around a moment that stays in place. A factor under 1 zooms in. */
export function zoom(view: Range, factor: number, around: number, limits: Range): Range {
  const length = Math.max((view.end - view.start) * factor, SHORTEST_VIEW);
  const scale = length / (view.end - view.start);
  return keepInside(around - (around - view.start) * scale, length, limits);
}

/** Moves the view without leaving the limits. */
export function pan(view: Range, by: number, limits: Range): Range {
  return keepInside(view.start + by, view.end - view.start, limits);
}

/** Shows a range with half an hour around it. */
export function viewAround(range: Range, limits: Range): Range {
  const start = range.start - 30 * MINUTE;
  return keepInside(start, range.end + 30 * MINUTE - start, limits);
}

/** Returns the hours that have activity, or the whole day if there is none. */
export function fitTo(blocks: Block[], day: Range): Range {
  const first = blocks[0];
  const last = blocks.at(-1);
  if (!first || !last) return day;
  const start = day.start + Math.floor((first.start - day.start) / HOUR) * HOUR;
  const end = day.start + Math.ceil((last.end - day.start) / HOUR) * HOUR;
  return keepInside(start, end - start, day);
}
