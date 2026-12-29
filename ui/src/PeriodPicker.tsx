import { dayRange, fromDateInput, toDateInput, type Range } from "./time";

interface Props {
  day: Range;
  today: Range;
  onChange: (day: Range) => void;
}

/** Buttons and a date field to choose which day to show. */
export function DayPicker({ day, today, onChange }: Props) {
  const isToday = day.start === today.start;
  return (
    <div className="day-picker">
      <button
        aria-label="Previous day"
        onClick={() => {
          onChange(dayRange(day.start, -1));
        }}
      >
        ‹
      </button>
      <input
        type="date"
        aria-label="Day"
        value={toDateInput(day.start)}
        max={toDateInput(today.start)}
        onChange={(event) => {
          const chosen = fromDateInput(event.target.value);
          if (chosen !== null) onChange(dayRange(chosen));
        }}
      />
      <button
        aria-label="Next day"
        disabled={isToday}
        onClick={() => {
          onChange(dayRange(day.start, 1));
        }}
      >
        ›
      </button>
      <button
        disabled={isToday}
        onClick={() => {
          onChange(today);
        }}
      >
        Today
      </button>
    </div>
  );
}
