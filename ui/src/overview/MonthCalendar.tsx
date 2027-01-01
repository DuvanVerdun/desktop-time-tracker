import type { CSSProperties } from "react";
import type { Calendar } from "../model/calendar";
import { formatDuration, type Range } from "../model/time";
import { partName } from "./facts";
import { longestTotal, type Part } from "./parts";
import { columnOf } from "./weeks";

const PALEST = 12;
const STRONGEST = 100;
const NEEDS_WHITE_TEXT = 0.7;

interface Props {
  days: Part[];
  calendar: Calendar;
  onPoint: (day: Part | null) => void;
  onDay: (day: Range) => void;
}

/** A month as a calendar. A stronger color is more time. */
export function MonthCalendar({ days, calendar, onPoint, onDay }: Props) {
  const longest = longestTotal(days);
  const names = days
    .slice(0, 7)
    .toSorted((a, b) => columnOf(a, calendar) - columnOf(b, calendar))
    .map((day) => partName(day, "week").slice(0, 3));
  return (
    <div className="days">
      {names.map((name) => (
        <span key={name} className="when">
          {name}
        </span>
      ))}
      {days.map((day, index) => {
        const strength = PALEST + (day.total / longest) * (STRONGEST - PALEST);
        const style: CSSProperties = {
          gridColumnStart: index === 0 ? columnOf(day, calendar) + 1 : undefined,
          background:
            day.total > 0
              ? `color-mix(in oklab, var(--accent) ${String(Math.round(strength))}%, var(--surface))`
              : undefined,
        };
        return (
          <button
            key={day.start}
            className={day.total / longest > NEEDS_WHITE_TEXT ? "strong" : undefined}
            style={style}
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
            {new Date(day.start).getDate()}
          </button>
        );
      })}
    </div>
  );
}
