import { useCallback, useState } from "react";
import { getTotals, type Category, type PlaceTotal } from "./api";
import { placeColor, placeName, placeOf } from "./apps";
import { Bars, type Bar } from "./Bars";
import type { Calendar } from "./calendar";
import { categoryColor, categoryName } from "./categories";
import { formatDuration, MINUTE, type Period, type Range } from "./time";
import { Trend } from "./Trend";
import { useLive } from "./useLive";

const PLACES_SHOWN = 10;

interface Props {
  range: Range;
  period: Period;
  calendar: Calendar;
  categories: Category[];
}

function sum(totals: { total: number }[]): number {
  return totals.reduce((all, { total }) => all + total, 0);
}

function toBar(place: PlaceTotal): Bar {
  const key = placeOf(place);
  return { key, name: placeName(place), color: placeColor(key), total: place.total };
}

/** The tab that shows where the time went. */
export function OverviewTab({ range, period, calendar, categories }: Props) {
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
  if (data.places.length === 0) {
    return <p className="empty">Nothing was recorded in this time.</p>;
  }

  const active = sum(data.places);
  const listed = data.places.filter(({ total }) => total >= MINUTE);
  const shown = showAll ? listed : listed.slice(0, PLACES_SHOWN);
  const places = shown.map(toBar);
  const rest = active - sum(shown);
  if (rest >= MINUTE) {
    places.push({ key: "", name: "Other", color: "var(--away)", total: rest });
  }
  const titles = data.titles
    .filter(({ total }) => total >= MINUTE)
    .map((title) => ({
      ...toBar(title),
      key: `${placeOf(title)} ${title.title}`,
      name: title.title,
    }));
  return (
    <section className="card" aria-label="Totals">
      <p className="hero">
        <strong>{formatDuration(active)}</strong> <span className="when">of active time</span>{" "}
        <Trend calendar={calendar} range={range} period={period} active={active} />
      </p>
      <Bars
        title="Categories"
        whole={active}
        bars={data.categories.map(({ id, total }) => ({
          key: String(id),
          name: categoryName(categories, id),
          color: categoryColor(id),
          total,
        }))}
      />
      {places.length > 0 && <Bars title="Apps and websites" whole={active} bars={places} />}
      {listed.length > PLACES_SHOWN && (
        <button
          className="more"
          onClick={() => {
            setShowAll(!showAll);
          }}
        >
          {showAll ? "Show fewer" : `Show all ${String(listed.length)}`}
        </button>
      )}
      {titles.length > 0 && (
        <Bars title="Window titles" whole={active} bars={titles} hasLongNames />
      )}
    </section>
  );
}
