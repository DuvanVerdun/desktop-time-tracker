import { useCallback } from "react";
import { getActiveTime } from "../api";
import type { Calendar } from "../model/calendar";
import { formatDuration, MINUTE, periodRange, type Period, type Range } from "../model/time";
import { useLive } from "../shared/useLive";

const SO_FAR: Record<Period, string> = {
  day: "yesterday at this time",
  week: "last week at this point",
  month: "last month at this point",
  year: "last year at this point",
};

interface Props {
  range: Range;
  period: Period;
  calendar: Calendar;
  /** The active time in the range. */
  active: number;
}

/**
 * A card that tells if there was more or less active time than in the period before. A period that is not
 * over is compared with the same part of the one before.
 */
export function Trend({ range, period, calendar, active }: Props) {
  const { start, end } = range;
  const { data: before } = useLive(
    useCallback(async () => {
      const previous = periodRange(start, period, -1, calendar);
      const now = Date.now();
      const samePart = previous.start + now - start;
      const { total } = await getActiveTime(previous.start, Math.min(previous.end, samePart));
      return { total, isOver: end <= now };
    }, [start, end, period, calendar]),
  );
  if (before === null || before.total === null) return null;
  const difference = active - before.total;
  const other = before.isOver ? `the ${period} before` : SO_FAR[period];
  const isSame = Math.abs(difference) < MINUTE;
  return (
    <div className="card">
      <dt>
        {isSame ? "as" : difference > 0 ? "more than" : "less than"} {other}
      </dt>
      <dd>
        {isSame ? "Same" : `${difference > 0 ? "↑" : "↓"} ${formatDuration(Math.abs(difference))}`}
      </dd>
    </div>
  );
}
