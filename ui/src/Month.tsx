import { useState, type CSSProperties } from "react";
import type { Category } from "./api";
import type { Calendar } from "./calendar";
import { categoryColor, categoryName } from "./categories";
import { partName } from "./facts";
import type { Part } from "./parts";
import { Rows } from "./Rows";
import { Split } from "./Split";
import { formatDuration, type Range } from "./time";
import { columnOf, toWeeks } from "./weeks";
import { WaveNote } from "./WaveNote";

const LOOKS = ["Calendar", "Wave", "Weeks"] as const;
const DAYS_BETWEEN_DATES = 7;
const PALEST = 12;
const STRONGEST = 100;
const NEEDS_WHITE_TEXT = 0.7;

interface Props {
  days: Part[];
  calendar: Calendar;
  categories: Category[];
  /** The category to show brighter than the others. */
  spotlight: number | null;
  /** Shows a day or a week closer. */
  onPart: (part: Range) => void;
}

/** A month in three looks that can be compared. */
export function Month(props: Props) {
  const { days, calendar, categories, spotlight, onPart } = props;
  const [look, setLook] = useState<(typeof LOOKS)[number]>("Calendar");
  const [pointed, setPointed] = useState<Part | null>(null);
  const [busiest] = days.toSorted((a, b) => b.total - a.total);
  const shown = pointed ?? busiest;
  const point = (day: Part | null) => {
    setPointed(day && day.total > 0 ? day : null);
  };
  return (
    <section
      className={look === "Wave" ? "card active-time waves month" : "card active-time month"}
      aria-label="When you were active"
    >
      <header>
        <h2>Active time</h2>{" "}
        <div className="tabs" role="group" aria-label="Look">
          {LOOKS.map((name) => (
            <button
              key={name}
              aria-pressed={look === name}
              onClick={() => {
                setLook(name);
              }}
            >
              {name}
            </button>
          ))}
        </div>
      </header>{" "}
      {look === "Wave" && (
        <>
          <DayWave days={days} spotlight={spotlight} onPoint={point} onDay={onPart} />
          {pointed ? (
            <DayNote day={pointed} categories={categories} />
          ) : (
            <p className="when">Each bar is a day. Taller means more time.</p>
          )}
        </>
      )}
      {look === "Calendar" && (
        <div className="month-pair">
          <Days days={days} calendar={calendar} onPoint={point} onDay={onPart} />
          {shown && <DayFacts day={shown} categories={categories} isBusiest={!pointed} />}
        </div>
      )}
      {look === "Weeks" && (
        <Rows
          parts={toWeeks(days, calendar)}
          nameOf={weekName}
          spotlight={spotlight}
          onPart={onPart}
        />
      )}
    </section>
  );
}

interface DaysProps {
  days: Part[];
  onPoint: (day: Part | null) => void;
  onDay: (day: Range) => void;
}

function DayWave({ days, spotlight, onPoint, onDay }: DaysProps & Pick<Props, "spotlight">) {
  const longest = Math.max(...days.map(({ total }) => total), 1);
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
                  opacity: spotlight === null || spotlight === id ? 1 : 0.2,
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

function Days({ days, calendar, onPoint, onDay }: DaysProps & Pick<Props, "calendar">) {
  const longest = Math.max(...days.map(({ total }) => total), 1);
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

function DayFacts({
  day,
  categories,
  isBusiest,
}: {
  day: Part;
  categories: Category[];
  isBusiest: boolean;
}) {
  return (
    <div className="day-facts">
      <span className="when">
        {isBusiest && "Busiest day, "}
        {partName(day, "month")}
      </span>
      <strong>{formatDuration(day.total)}</strong>
      <Split totals={day.categories} whole={day.total} spotlight={null} />
      <ul>
        {day.categories
          .toSorted((a, b) => b.total - a.total)
          .slice(0, 4)
          .map(({ id, total }) => (
            <li key={id}>
              <span className="swatch" style={{ background: categoryColor(id) }} />
              {categoryName(categories, id)}
              <span className="number when">{formatDuration(total)}</span>
            </li>
          ))}
      </ul>
    </div>
  );
}

function DayNote({ day, categories }: { day: Part; categories: Category[] }) {
  const [main] = day.categories.toSorted((a, b) => b.total - a.total);
  const category = main?.id ?? 0;
  return (
    <WaveNote
      category={category}
      name={`Mostly ${categoryName(categories, category)}`}
      total={day.total}
      when={partName(day, "month")}
    />
  );
}

function weekName({ start, end }: Range): string {
  const first = new Date(start);
  const month = first.toLocaleString("en-US", { month: "short" });
  return `${month} ${String(first.getDate())} – ${String(new Date(end - 1).getDate())}`;
}
