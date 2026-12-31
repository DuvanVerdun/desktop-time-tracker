import type { Block } from "./api";
import { toLanes, toRuns, type Mark } from "./lanes";
import { MINUTE } from "./time";

const SHORTEST = 10 * MINUTE;
const LONGEST_GAP = 5 * MINUTE;
const SHORTEST_AWAY = 15 * MINUTE;

/** A stretch of the day that was mostly about one thing. */
export interface Session extends Mark {
  /** Null while away. */
  category: number | null;
}

function touches(a: Mark, b: Mark): boolean {
  return Math.max(a.start, b.start) - Math.min(a.end, b.end) <= LONGEST_GAP;
}

function join(a: Session, b: Session, category: number | null): Session {
  return { start: a.start, end: b.end, blocks: [...a.blocks, ...b.blocks], category };
}

function joinSame(sessions: Session[]): Session[] {
  const joined: Session[] = [];
  for (const session of sessions) {
    const last = joined.at(-1);
    if (last?.category === session.category && touches(last, session)) {
      joined[joined.length - 1] = join(last, session, last.category);
    } else {
      joined.push(session);
    }
  }
  return joined;
}

function lengthOf({ start, end }: Mark): number {
  return end - start;
}

function absorbShortest(sessions: Session[]): Session[] | null {
  const neighborsOf = (session: Session) => {
    const index = sessions.indexOf(session);
    return [sessions[index - 1], sessions[index + 1]].filter(
      (near) => near !== undefined && touches(near, session),
    ) as Session[];
  };
  const [shortest] = sessions
    .filter((session) => lengthOf(session) < SHORTEST && neighborsOf(session).length > 0)
    .sort((a, b) => lengthOf(a) - lengthOf(b));
  if (!shortest) return null;
  const [host] = neighborsOf(shortest).sort((a, b) => lengthOf(b) - lengthOf(a));
  if (!host) return null;
  const [first, second] = host.start < shortest.start ? [host, shortest] : [shortest, host];
  return joinSame(
    sessions
      .filter((session) => session !== second)
      .map((session) => (session === first ? join(first, second, host.category) : session)),
  );
}

/**
 * Turns the blocks of a day into a few sessions. A quick look at something else does not end a
 * session: it becomes a part of its longest neighbor. Long times away are sessions too.
 */
export function toSessions(blocks: Block[]): Session[] {
  let active = joinSame(
    toRuns(blocks, LONGEST_GAP).map((run) => ({ ...run, category: run.blocks[0]?.category ?? 0 })),
  );
  for (let next = absorbShortest(active); next; next = absorbShortest(active)) active = next;
  const away = blocks
    .filter(({ window, start, end }) => !window && end - start >= SHORTEST_AWAY)
    .map((block) => ({ start: block.start, end: block.end, blocks: [block], category: null }));
  return [...active, ...away].sort((a, b) => a.start - b.start);
}

/** Returns the longest active session, or null if there was no activity. */
export function longestSession(sessions: Session[]): Session | null {
  const [longest] = sessions
    .filter(({ category }) => category !== null)
    .sort((a, b) => lengthOf(b) - lengthOf(a));
  return longest ?? null;
}

/**
 * Names the most used apps and websites, longest first. Those used for less than a minute are left
 * out, except the first.
 */
export function mainPlaces(blocks: Block[], most: number): string[] {
  return toLanes(blocks)
    .slice(0, most)
    .filter(({ total }, index) => index === 0 || total >= MINUTE)
    .map(({ name }) => name);
}

/** Names a session after its two main apps and websites, or what the user did while away. */
export function sessionTitle({ blocks, category }: Session): string {
  const label = blocks[0]?.label ?? "";
  if (category === null) return label === "" ? "Away" : label;
  return mainPlaces(blocks, 2).join(" and ");
}
