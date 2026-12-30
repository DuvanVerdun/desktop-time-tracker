import { useState } from "react";
import type { Block, Category } from "./api";
import type { Calendar } from "./calendar";
import { Columns } from "./Columns";
import { factsOf } from "./facts";
import { Legend } from "./Legend";
import { Ranking } from "./Ranking";
import { Ring } from "./Ring";
import { formatDuration, type Period, type Range } from "./time";
import { Trend } from "./Trend";
import { usePeriodData } from "./usePeriodData";

/** What the overview needs to know about the page around it. */
export interface OverviewProps {
  range: Range;
  period: Period;
  calendar: Calendar;
  categories: Category[];
  /** Shows a day, week or month closer. */
  onPart: (part: Range) => void;
  /** Shows a block in the timeline. */
  onBlock: (block: Block) => void;
}

/** The tab that shows where the time went. */
export function OverviewTab(props: OverviewProps) {
  const { range, period, calendar, categories, onPart, onBlock } = props;
  const { data, error } = usePeriodData(range, period, calendar);
  const [pointed, setPointed] = useState<number | null>(null);
  const [chosen, setChosen] = useState<number | null>(null);
  if (error) {
    return (
      <p className="notice" role="alert">
        {error}
      </p>
    );
  }
  if (!data) return null;
  const { totals, parts, blocks } = data;
  if (totals.places.length === 0) {
    return <p className="empty">Nothing was recorded in this time.</p>;
  }
  const active = totals.places.reduce((sum, { total }) => sum + total, 0);
  const spotlight = pointed ?? chosen;
  const hasColumns = period === "day" || period === "week";
  return (
    <>
      <section className="summary" aria-label="Totals">
        <Ring
          period={period}
          parts={parts}
          blocks={blocks}
          categories={categories}
          spotlight={spotlight}
          onPart={onPart}
          onBlock={onBlock}
        >
          <span className="when">Active</span>
          <strong>{formatDuration(active)}</strong>
          <Trend calendar={calendar} range={range} period={period} active={active} />
        </Ring>
        <div>
          <Legend
            totals={totals.categories}
            categories={categories}
            active={active}
            chosen={chosen}
            onPoint={setPointed}
            onChoose={setChosen}
          />
          <dl className="facts">
            {factsOf(period, parts, blocks).map(({ name, value }) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
      <div className={hasColumns ? "pair" : undefined}>
        {hasColumns && (
          <Columns
            period={period}
            parts={parts}
            categories={categories}
            spotlight={spotlight}
            onPart={period === "day" ? null : onPart}
          />
        )}
        <Ranking totals={totals} categories={categories} active={active} />
      </div>
    </>
  );
}
