import { useCallback, useState } from "react";
import { getTotals, type PlaceTotal } from "./api";
import { placeColor, placeName, placeOf } from "./apps";
import { formatDuration, type Range } from "./time";
import { useLive } from "./useLive";

const PLACES_SHOWN = 10;

interface Props {
  range: Range;
}

function sum(totals: PlaceTotal[]): number {
  return totals.reduce((all, { total }) => all + total, 0);
}

function formatShare(share: number): string {
  return share < 0.01 ? "<1%" : `${String(Math.round(share * 100))}%`;
}

/** The tab that shows how long each app and website was used. */
export function TotalsTab({ range }: Props) {
  const { start, end } = range;
  const { data, error } = useLive(useCallback(() => getTotals(start, end), [start, end]));
  const [showAll, setShowAll] = useState(false);
  if (error) {
    return (
      <p className="notice" role="alert">
        {error}
      </p>
    );
  }
  if (!data) return null;
  if (data.length === 0) return <p className="empty">Nothing was recorded in this time.</p>;

  const active = sum(data);
  const hidden = data.slice(PLACES_SHOWN);
  const longest = Math.max(data[0]?.total ?? 0, showAll ? 0 : sum(hidden));
  const row = (key: string, name: string, color: string, total: number) => (
    <tr key={key}>
      <th scope="row" title={key}>
        <span className="swatch" style={{ background: color }} />
        {name}
      </th>
      <td className="bar-cell">
        <span
          className="bar"
          style={{ width: `${String((total / longest) * 100)}%`, background: color }}
        />
      </td>
      <td className="number">{formatDuration(total)}</td>
      <td className="number when">{formatShare(total / active)}</td>
    </tr>
  );
  return (
    <section className="card" aria-label="Totals">
      <p className="hero">
        <strong>{formatDuration(active)}</strong> <span className="when">of active time</span>
      </p>
      <table className="totals">
        <tbody>
          {(showAll ? data : data.slice(0, PLACES_SHOWN)).map((place) =>
            row(placeOf(place), placeName(place), placeColor(placeOf(place)), place.total),
          )}
          {!showAll && hidden.length > 0 && row("other", "Other", "var(--away)", sum(hidden))}
        </tbody>
      </table>
      {hidden.length > 0 && (
        <button
          className="more"
          onClick={() => {
            setShowAll(!showAll);
          }}
        >
          {showAll ? "Show fewer" : `Show all ${String(data.length)}`}
        </button>
      )}
    </section>
  );
}
