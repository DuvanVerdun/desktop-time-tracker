import type { Block } from "./api";
import { placeName, placeOf } from "./apps";
import type { Mark } from "./lanes";

const LONGEST_PAUSE = 1000;

/** The time in one app or website before going to another one. */
export interface Visit extends Mark {
  /** Null while away. */
  place: string | null;
  name: string;
}

/** Turns blocks into visits, oldest first. A new title doesn't start a new visit. */
export function toVisits(blocks: Block[]): Visit[] {
  const visits: Visit[] = [];
  for (const block of blocks) {
    const { start, end, window, label } = block;
    const place = window && placeOf(window);
    const last = visits.at(-1);
    if (
      last?.place === place &&
      last.blocks[0]?.label === label &&
      start - last.end <= LONGEST_PAUSE
    ) {
      last.blocks.push(block);
      last.end = end;
    } else {
      const name = window ? placeName(window) : label || "Away";
      visits.push({ start, end, blocks: [block], place, name });
    }
  }
  return visits;
}

/**
 * Puts short visits that follow each other in one group. Any other visit is alone in its group.
 * @param shortest - Visits under this time, in milliseconds, are short.
 */
export function groupShort(visits: Visit[], shortest: number): Visit[][] {
  const isShort = ({ start, end, place }: Visit) => place !== null && end - start < shortest;
  const groups: Visit[][] = [];
  for (const visit of visits) {
    const group = groups.at(-1);
    const last = group?.at(-1);
    if (
      group &&
      last &&
      isShort(last) &&
      isShort(visit) &&
      visit.start - last.end <= LONGEST_PAUSE
    ) {
      group.push(visit);
    } else {
      groups.push([visit]);
    }
  }
  return groups;
}

/** Returns the longest visit to an app or website, or null if there is none. */
export function longestVisit(visits: Visit[]): Visit | null {
  return visits
    .filter(({ place }) => place !== null)
    .reduce<Visit | null>(
      (best, visit) => (best && best.end - best.start >= visit.end - visit.start ? best : visit),
      null,
    );
}
