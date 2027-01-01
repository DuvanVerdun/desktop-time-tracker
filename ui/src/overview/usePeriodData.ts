import { useMemo } from "react";
import { getTimeline, getTotals, type Block, type Totals } from "../api";
import type { Calendar } from "../model/calendar";
import type { Period, Range } from "../model/time";
import { useLive } from "../shared/useLive";
import { partOfBlocks, splitPeriod, toPart, type Part } from "./parts";

/** Everything the overview shows about one period. */
export interface PeriodData {
  totals: Totals;
  parts: Part[];
  /** Empty for months and years, which have too many. */
  blocks: Block[];
}

function loader(range: Range, period: Period, calendar: Calendar): () => Promise<PeriodData> {
  const ranges = splitPeriod(range, period, calendar);
  const finished = new Map<number, Part>();

  const loadPart = async (part: Range): Promise<Part> => {
    const saved = finished.get(part.start);
    if (saved) return saved;
    const now = Date.now();
    if (part.start > now) return toPart(part, []);
    const loaded = toPart(part, (await getTotals(part.start, part.end)).categories);
    if (part.end <= now) finished.set(part.start, loaded);
    return loaded;
  };

  return async () => {
    if (period === "month" || period === "year") {
      const [totals, parts] = await Promise.all([
        getTotals(range.start, range.end),
        Promise.all(ranges.map(loadPart)),
      ]);
      return { totals, parts, blocks: [] };
    }
    const [totals, blocks] = await Promise.all([
      getTotals(range.start, range.end),
      getTimeline(range.start, range.end),
    ]);
    return { totals, blocks, parts: ranges.map((part) => partOfBlocks(blocks, part)) };
  };
}

/** Loads a period and keeps it up to date. Parts that are over are only asked for once. */
export function usePeriodData({ start, end }: Range, period: Period, calendar: Calendar) {
  return useLive(
    useMemo(() => loader({ start, end }, period, calendar), [start, end, period, calendar]),
  );
}
