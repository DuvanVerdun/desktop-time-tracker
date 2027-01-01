import { DAY_STARTS, type Calendar } from "../model/calendar";

interface Props {
  calendar: Calendar;
  onChange: (calendar: Calendar) => void;
}

/** The choice of when days and weeks start. */
export function CalendarPicker({ calendar, onChange }: Props) {
  return (
    <section className="card">
      <h2>Day and week</h2>
      <p>If you stay up late, start the day later, so the night counts as the day before.</p>
      <div className="line choices">
        <label>
          Day starts at
          <select
            value={calendar.dayStart}
            onChange={(event) => {
              onChange({ ...calendar, dayStart: Number(event.target.value) });
            }}
          >
            {DAY_STARTS.map((hour) => (
              <option key={hour} value={hour}>
                {hour === 0 ? "Midnight" : `${String(hour)} AM`}
              </option>
            ))}
          </select>
        </label>
        <label>
          Week starts on
          <select
            value={calendar.weekStart}
            onChange={(event) => {
              const weekStart = event.target.value === "sunday" ? "sunday" : "monday";
              onChange({ ...calendar, weekStart });
            }}
          >
            <option value="monday">Monday</option>
            <option value="sunday">Sunday</option>
          </select>
        </label>
      </div>
    </section>
  );
}
