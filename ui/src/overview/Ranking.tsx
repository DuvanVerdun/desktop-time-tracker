import { useState } from "react";
import type { Totals } from "../api";
import { placeOf, totalsOfApps } from "../model/apps";
import { mostlyIn, OTHER } from "../model/categories";
import { sum } from "../model/sums";
import { MINUTE } from "../model/time";
import { Bars, type Bar } from "../shared/Bars";
import { Choice } from "../shared/Choice";

const SHOWN = 7;
const LISTS = ["Apps", "Websites", "Titles"] as const;

type List = (typeof LISTS)[number];

interface Props {
  totals: Totals;
  /** All the active time. */
  active: number;
}

function barsOf(list: List, { places, titles }: Totals): Bar[] {
  if (list === "Apps") {
    return totalsOfApps(places).map(({ app, name, total, places: inside }) => ({
      key: app,
      name,
      category: mostlyIn(inside),
      total,
    }));
  }
  if (list === "Websites") {
    return places
      .filter(({ website }) => website)
      .map((place) => ({
        key: `${place.app} ${place.website}`,
        name: place.website,
        category: place.category,
        total: place.total,
      }));
  }
  return titles.map((title) => ({
    key: `${placeOf(title)} ${title.title}`,
    name: title.title,
    category: title.category,
    total: title.total,
  }));
}

/** What was used the most: apps, websites or window titles. */
export function Ranking({ totals, active }: Props) {
  const [list, setList] = useState<List>("Apps");
  const [showAll, setShowAll] = useState(false);
  const all = barsOf(list, totals).filter(({ total }) => total >= MINUTE);
  const bars = showAll ? all : all.slice(0, SHOWN);
  const rest = active - sum(bars.map(({ total }) => total));
  if (list === "Apps" && rest >= MINUTE) {
    bars.push({ key: "", name: "Other", category: OTHER, total: rest });
  }
  return (
    <section className="card ranking" aria-label="Most used">
      <header>
        <h2>Most used</h2>
        <Choice label="List" options={LISTS} chosen={list} onChoose={setList} />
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
