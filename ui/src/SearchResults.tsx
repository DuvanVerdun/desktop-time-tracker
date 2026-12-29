import { useCallback } from "react";
import { search, type SearchResult } from "./api";
import { placeColor, placeName, placeOf } from "./apps";
import { formatDuration, formatMoment } from "./time";
import { useLive } from "./useLive";

interface Props {
  words: string;
  onOpen: (result: SearchResult) => void;
}

/** What the search found, most recent first. */
export function SearchResults({ words, onOpen }: Props) {
  const { data, error } = useLive(useCallback(() => search(words), [words]));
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
                  style={{ background: placeColor(window && placeOf(window)) }}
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
