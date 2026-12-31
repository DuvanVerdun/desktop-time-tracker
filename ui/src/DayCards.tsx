import type { CSSProperties } from "react";
import type { Category } from "./api";
import { placeCards } from "./cardPlaces";
import { categoryColor, categoryName } from "./categories";
import "./cards.css";
import { sessionTitle, type Session } from "./sessions";
import { formatDuration, formatTime, HOUR, MINUTE, type Range } from "./time";

const HOUR_PX = 104;
const ONE_LINE = 28 * MINUTE;
const SHORTEST = 12 * MINUTE;

interface Props {
  sessions: Session[];
  /** The hours to show. */
  view: Range;
  categories: Category[];
  selected: Session | null;
  onSelect: (session: Session) => void;
}

function toPixels(time: number): string {
  return `${String((time / HOUR) * HOUR_PX)}px`;
}

/** A day from top to bottom, with one card per session. */
export function DayCards({ sessions, view, categories, selected, onSelect }: Props) {
  const hours = Array.from(
    { length: Math.round((view.end - view.start) / HOUR) + 1 },
    (_, index) => view.start + index * HOUR,
  );
  const places = placeCards(sessions, SHORTEST);
  const bottom = Math.max(view.end, places.at(-1)?.end ?? 0);
  return (
    <section
      className="day-cards"
      aria-label="Sessions"
      style={{ height: toPixels(bottom - view.start) }}
    >
      {hours.map((hour) => (
        <span key={hour} className="hour" style={{ top: toPixels(hour - view.start) }}>
          {formatTime(hour)}
        </span>
      ))}
      {sessions.map((session, index) => {
        const { start, end, category } = session;
        const place = places[index] ?? session;
        const length = place.end - place.start;
        const style: CSSProperties & Record<"--color", string> = {
          "--color": categoryColor(category),
          top: toPixels(place.start - view.start),
          height: toPixels(length),
        };
        const looks = ["session", category === null && "away", length < ONE_LINE && "short"];
        return (
          <button
            key={start}
            className={looks.filter(Boolean).join(" ")}
            aria-pressed={selected?.start === start}
            style={style}
            onClick={() => {
              onSelect(session);
            }}
          >
            <strong>{sessionTitle(session)}</strong>
            {category !== null && (
              <span className="session-category">{categoryName(categories, category)}</span>
            )}
            <span className="session-time">{formatDuration(end - start)}</span>
          </button>
        );
      })}
    </section>
  );
}
