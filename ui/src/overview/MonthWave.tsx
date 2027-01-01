import { categoryColor, isFaded } from "../model/categories";
import { formatDuration, type Range } from "../model/time";
import { partName } from "./facts";
import { longestTotal, type Part } from "./parts";

const DAYS_BETWEEN_DATES = 7;

interface Props {
  days: Part[];
  /** The category to show brighter than the others. */
  spotlight: number | null;
  onPoint: (day: Part | null) => void;
  onDay: (day: Range) => void;
}

/** A month as one bar per day, divided into categories. */
export function MonthWave({ days, spotlight, onPoint, onDay }: Props) {
  const longest = longestTotal(days);
  return (
    <div className="day-wave">
      {days.map((day, index) => (
        <button
          key={day.start}
          aria-label={`${partName(day, "month")}: ${formatDuration(day.total)}`}
          onPointerEnter={() => {
            onPoint(day);
          }}
          onPointerLeave={() => {
            onPoint(null);
          }}
          onClick={() => {
            onDay(day);
          }}
        >
          <span className="day-bar" style={{ height: `${String((day.total / longest) * 100)}%` }}>
            {day.categories.map(({ id, total }) => (
              <span
                key={id}
                style={{
                  flexGrow: total,
                  background: categoryColor(id),
                  opacity: isFaded(id, spotlight) ? 0.2 : 1,
                }}
              />
            ))}
          </span>
          <span className="day-date">
            {index % DAYS_BETWEEN_DATES === 0 && new Date(day.start).getDate()}
          </span>
        </button>
      ))}
    </div>
  );
}
