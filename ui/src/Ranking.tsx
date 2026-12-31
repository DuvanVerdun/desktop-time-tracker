import { useState } from "react";
import type { Category, Totals } from "./api";
import { placeOf, totalsOfApps } from "./apps";
import { Bars, type Bar } from "./Bars";
import { categoryColor, findCategory, mostlyIn, OTHER } from "./categories";
import { MINUTE } from "./time";

const SHOWN = 7;
const LISTS = ["Apps", "Websites", "Titles"] as const;

type List = (typeof LISTS)[number];

interface Props {
  totals: Totals;
  categories: Category[];
  /** All the active time. */
  active: number;
}

function barsOf(list: List, { places, titles }: Totals, categories: Category[]): Bar[] {
  const colorOf = (place: Parameters<typeof findCategory>[1]) =>
    categoryColor(findCategory(categories, place));
  if (list === "Apps") {
    return totalsOfApps(places).map(({ app, name, total, places: inside }) => ({
      key: app,
      name,
      color: categoryColor(mostlyIn(categories, inside)),
      total,
    }));
  }
  if (list === "Websites") {
    return places
      .filter(({ website }) => website)
      .map((place) => ({
        key: `${place.app} ${place.website}`,
        name: place.website,
        color: colorOf(place),
        total: place.total,
      }));
  }
  return titles.map((title) => ({
    key: `${placeOf(title)} ${title.title}`,
    name: title.title,
    color: colorOf(title),
    total: title.total,
  }));
}

/** What was used the most: apps, websites or window titles. */
export function Ranking({ totals, categories, active }: Props) {
  const [list, setList] = useState<List>("Apps");
  const [showAll, setShowAll] = useState(false);
  const all = barsOf(list, totals, categories).filter(({ total }) => total >= MINUTE);
  const bars = showAll ? all : all.slice(0, SHOWN);
  const rest = active - bars.reduce((sum, { total }) => sum + total, 0);
  if (list === "Apps" && rest >= MINUTE) {
    bars.push({ key: "", name: "Other", color: categoryColor(OTHER), total: rest });
  }
  return (
    <section className="card ranking" aria-label="Most used">
      <header>
        <h2>Most used</h2>
        <div className="tabs" role="group" aria-label="List">
          {LISTS.map((name) => (
            <button
              key={name}
              aria-pressed={list === name}
              onClick={() => {
                setList(name);
              }}
            >
              {name}
            </button>
          ))}
        </div>
      </header>
      {bars.length > 0 ? (
        <Bars title={list} whole={active} bars={bars} hasLongNames={list === "Titles"} />
      ) : (
        <p>Nothing here in this time.</p>
      )}
      {all.length > SHOWN && (
        <button
          className="more"
          onClick={() => {
            setShowAll(!showAll);
          }}
        >
          {showAll ? "Show fewer" : `Show all ${String(all.length)}`}
        </button>
      )}
    </section>
  );
}
