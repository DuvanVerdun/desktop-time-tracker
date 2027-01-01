import type { Block } from "../api";
import { HOUR, lengthOf, type Range } from "./time";

function keepInside(start: number, length: number, limits: Range): Range {
  const fitting = Math.min(length, lengthOf(limits));
  const moved = Math.min(Math.max(start, limits.start), limits.end - fitting);
  return { start: moved, end: moved + fitting };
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
