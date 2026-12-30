import type { Block } from "./api";
import type { Part } from "./parts";
import { formatDuration, formatTime, type Period } from "./time";

/** One short thing worth knowing about a period. */
export interface Fact {
  name: string;
  value: string;
}

function dayFacts(blocks: Block[]): Fact[] {
  const first = blocks.find(({ window }) => window);
  if (!first) return [];
  const away = blocks.reduce((sum, { start, end, window }) => sum + (window ? 0 : end - start), 0);
  return [
    { name: "Started", value: formatTime(first.start) },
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

/** Picks two facts about a period that no picture shows. A day has its own ones. */
export function factsOf(period: Period, parts: Part[], blocks: Block[]): Fact[] {
  if (period === "day") return dayFacts(blocks);
  const used = parts.filter(({ total }) => total > 0);
  if (used.length === 0) return [];
  const unit = period === "year" ? "month" : "day";
  const average = used.reduce((sum, { total }) => sum + total, 0) / used.length;
  return [
    { name: `Average ${unit}`, value: formatDuration(average) },
    { name: `Active ${unit}s`, value: `${String(used.length)} of ${String(parts.length)}` },
  ];
}
