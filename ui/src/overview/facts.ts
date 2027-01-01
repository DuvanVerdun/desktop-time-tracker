import type { Block } from "../api";
import { longestSession, toSessions } from "../model/sessions";
import { sum } from "../model/sums";
import { formatDuration, formatTime, lengthOf, type Period } from "../model/time";
import { longestFirst, type Part } from "./parts";

/** One short thing worth knowing about a period. */
export interface Fact {
  name: string;
  value: string;
}

function dayFacts(blocks: Block[]): Fact[] {
  const first = blocks.find(({ window }) => window);
  const longest = longestSession(toSessions(blocks));
  if (!first || !longest) return [];
  const away = sum(blocks.filter(({ window }) => !window).map(lengthOf));
  return [
    { name: "Started", value: formatTime(first.start) },
    { name: "Longest focus", value: formatDuration(lengthOf(longest)) },
    { name: "Away", value: formatDuration(away) },
  ];
}

/** Returns the name of a part, such as `Monday`, `January 5` or `March`. */
export function partName({ start }: Pick<Part, "start">, period: Period): string {
  const options: Record<Period, Intl.DateTimeFormatOptions> = {
    day: { hour: "2-digit", minute: "2-digit", hourCycle: "h23" },
    week: { weekday: "long" },
    month: { month: "long", day: "numeric" },
    year: { month: "long" },
  };
  return new Date(start).toLocaleString("en-US", options[period]);
}

/** Picks three facts about a period. A day has its own ones. */
export function factsOf(period: Period, parts: Part[], blocks: Block[]): Fact[] {
  if (period === "day") return dayFacts(blocks);
  const used = parts.filter(({ total }) => total > 0);
  const [busiest] = longestFirst(used);
  if (!busiest) return [];
  const unit = period === "year" ? "month" : "day";
  const average = sum(used.map(({ total }) => total)) / used.length;
  return [
    { name: `Average ${unit}`, value: formatDuration(average) },
    { name: `Busiest ${unit}`, value: partName(busiest, period) },
    { name: `Active ${unit}s`, value: `${String(used.length)} of ${String(parts.length)}` },
  ];
}
