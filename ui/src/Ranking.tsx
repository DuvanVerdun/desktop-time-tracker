import { useState } from "react";
import type { Category, PlaceTotal, Totals } from "./api";
import { placeName, placeOf } from "./apps";
import { Bars, type Bar } from "./Bars";
import { categoryColor, findCategory, OTHER } from "./categories";
import { MINUTE } from "./time";

const SHOWN = 7;
const LISTS = ["Apps and websites", "Window titles"] as const;

interface Props {
  totals: Totals;
  categories: Category[];
  /** All the active time. */
  active: number;
}

function sum(bars: { total: number }[]): number {
  return bars.reduce((all, { total }) => all + total, 0);
}

/** What was used the most: apps and websites, or window titles. */
export function Ranking({ totals, categories, active }: Props) {
  const [list, setList] = useState<(typeof LISTS)[number]>(LISTS[0]);
  const [showAll, setShowAll] = useState(false);
  const toBar = (key: string, name: string, place: PlaceTotal & { title?: string }): Bar => ({
    key,
    name,
    color: categoryColor(findCategory(categories, place)),
    total: place.total,
  });
  const all = (
    list === "Window titles"
      ? totals.titles.map((title) => toBar(`${placeOf(title)} ${title.title}`, title.title, title))
      : totals.places.map((place) => toBar(placeOf(place), placeName(place), place))
  ).filter(({ total }) => total >= MINUTE);
  const bars = showAll ? all : all.slice(0, SHOWN);
  const rest = active - sum(bars);
  if (list === "Apps and websites" && rest >= MINUTE) {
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
              {name === "Window titles" ? "Titles" : "Apps"}
            </button>
          ))}
        </div>
      </header>
      <Bars title={list} whole={active} bars={bars} hasLongNames={list === "Window titles"} />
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
