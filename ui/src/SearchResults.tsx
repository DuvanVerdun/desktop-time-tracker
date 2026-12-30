import { useCallback } from "react";
import { search, type Category, type SearchResult } from "./api";
import { placeName } from "./apps";
import type { Calendar } from "./calendar";
import { categoryColor, findCategory } from "./categories";
import { formatDuration, formatMoment, periodRange, type Period, type Range } from "./time";
import { useLive } from "./useLive";

const PERIODS_SHOWN: { name: string; period: Period | null }[] = [
  { name: "Today", period: "day" },
  { name: "This week", period: "week" },
  { name: "This month", period: "month" },
  { name: "All time", period: null },
];

interface Props {
  words: string;
  today: Range;
  calendar: Calendar;
  categories: Category[];
  onOpen: (result: SearchResult) => void;
}

/** How much time the search found, and in what, most recent first. */
export function SearchResults({ words, today, calendar, categories, onOpen }: Props) {
  const { start } = today;
  const { data, error } = useLive(
    useCallback(() => {
      const since = PERIODS_SHOWN.map(({ period }) =>
        period ? periodRange(start, period, 0, calendar).start : 0,
      );
      return search(words, since);
    }, [words, start, calendar]),
  );
  if (error) {
    return (
      <p className="notice" role="alert">
        {error}
      </p>
    );
  }
  if (!data) return null;
  if (data.found === 0) return <p className="empty">Nothing was found.</p>;
  const hidden = data.found - data.results.length;
  return (
    <section className="card" aria-label="Search results">
      <dl className="totals">
        {PERIODS_SHOWN.map(({ name }, index) => (
          <div key={name}>
            <dt className="when">{name}</dt>
            <dd>{formatDuration(data.totals[index] ?? 0)}</dd>
          </div>
        ))}
      </dl>
      <ul className="results">
        {data.results.map((result) => {
          const { window, label, total, start } = result;
          const name = window ? placeName(window) : "Away";
          return (
            <li key={`${String(start)} ${name}`}>
              <button
                onClick={() => {
                  onOpen(result);
                }}
              >
                <span
                  className="swatch"
                  style={{ background: categoryColor(window && findCategory(categories, window)) }}
                />
                <span className="found">{(window ? window.title : label) || "No title"}</span>
                <span className="when">{name}</span>
                <span className="when">{formatMoment(start)}</span>
                <span className="number">{formatDuration(total)}</span>
              </button>
            </li>
          );
        })}
      </ul>
      {hidden > 0 && <p>and {hidden} older. Add a word to find less.</p>}
    </section>
  );
}
