import type { Calendar } from "./calendar";
import { fromDateInput, periodRange, PERIODS, toDateInput, type Period, type Range } from "./time";

const NOW_LABELS: Record<Period, string> = {
  day: "Today",
  week: "This week",
  month: "This month",
  year: "This year",
};

interface Props {
  range: Range;
  period: Period;
  today: Range;
  calendar: Calendar;
  /** Shows the period that contains a moment. Null means today, also when the next day starts. */
  onMove: (moment: number | null) => void;
  /** Null when only days can be shown. */
  onPeriod: ((period: Period) => void) | null;
}

/** Buttons and a date field to choose which day, week, month or year to show. */
export function PeriodPicker({ range, period, today, calendar, onMove, onPeriod }: Props) {
  const isNow = range.end > today.start;
  const move = (moment: number) => {
    onMove(moment >= today.start ? null : moment);
  };
  return (
    <div className="line">
      {onPeriod && (
        <div className="tabs" role="group" aria-label="Period">
          {PERIODS.map((name) => (
            <button
              key={name}
              aria-pressed={period === name}
              onClick={() => {
                onPeriod(name);
              }}
            >
              {name.charAt(0).toUpperCase() + name.slice(1)}
            </button>
          ))}
        </div>
      )}
      <button
        aria-label={`Previous ${period}`}
        onClick={() => {
          move(periodRange(range.start, period, -1, calendar).start);
        }}
      >
        ‹
      </button>
      <input
        type="date"
        aria-label="Day"
        value={toDateInput(isNow ? today.start : range.start)}
        max={toDateInput(today.start)}
        onChange={(event) => {
          const chosen = fromDateInput(event.target.value);
          if (chosen !== null) move(chosen);
        }}
      />
      <button
        aria-label={`Next ${period}`}
        disabled={isNow}
        onClick={() => {
          const next = periodRange(range.start, period, 1, calendar);
          move(next.end > today.start ? today.start : next.start);
        }}
      >
        ›
      </button>
      <button
        className="now"
        disabled={isNow}
        onClick={() => {
          onMove(null);
        }}
      >
        {NOW_LABELS[period]}
      </button>
    </div>
  );
}
