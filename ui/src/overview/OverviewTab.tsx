import { useState } from "react";
import type { Block, Category } from "../api";
import type { Calendar } from "../model/calendar";
import { categoryName } from "../model/categories";
import { sum } from "../model/sums";
import { formatDuration, type Period, type Range } from "../model/time";
import { formatShare } from "../shared/Bars";
import { Problem } from "../shared/Problem";
import { Donut } from "./Donut";
import { factsOf, partName } from "./facts";
import { Month } from "./Month";
import { Pattern } from "./Pattern";
import { Ranking } from "./Ranking";
import { Rows } from "./Rows";
import { Trend } from "./Trend";
import { usePeriodData } from "./usePeriodData";
import { Wave } from "./Wave";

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
  const [spotlight, setSpotlight] = useState<number | null>(null);
  if (error) return <Problem text={error} />;
  if (!data) return null;
  const { totals, parts, blocks } = data;
  const [main] = totals.categories;
  if (!main || totals.places.length === 0) {
    return <p className="empty">Nothing was recorded in this time.</p>;
  }
  const active = sum(totals.places.map(({ total }) => total));
  return (
    <>
      <p className="total" aria-label="Total active time">
        {formatDuration(active)}
      </p>
      {(period === "day" || period === "week") && (
        <Wave
          days={period === "day" ? [{ ...range, total: active, categories: [] }] : parts}
          blocks={blocks}
          categories={categories}
          spotlight={spotlight}
          onDay={period === "day" ? null : onPart}
          onBlock={onBlock}
        />
      )}
      {period === "month" && (
        <Month
          days={parts}
          calendar={calendar}
          categories={categories}
          spotlight={spotlight}
          onPart={onPart}
        />
      )}
      {period === "year" && (
        <section className="card active-time" aria-label="When you were active">
          <header>
            <h2>Active time</h2>
          </header>
          <Rows
            parts={parts}
            nameOf={(month) => partName(month, "year")}
            spotlight={spotlight}
            onPart={onPart}
          />
        </section>
      )}
      <dl className="facts">
        {factsOf(period, parts, blocks).map(({ name, value }) => (
          <div key={name} className="card">
            <dt>{name}</dt>
            <dd>{value}</dd>
          </div>
        ))}
        <Trend calendar={calendar} range={range} period={period} active={active} />
      </dl>
      <div className="pair">
        <section className="card" aria-label="Totals">
          <header>
            <h2>Activities</h2>
          </header>
          <Donut
            totals={totals.categories}
            categories={categories}
            active={active}
            spotlight={spotlight}
            onPoint={setSpotlight}
          >
            <span className="when">{categoryName(categories, main.id)}</span>
            <strong>{formatShare(main.total / active)}</strong>
          </Donut>
        </section>
        <Ranking totals={totals} active={active} />
      </div>
      <Pattern
        range={range}
        period={period}
        totals={totals.categories}
        parts={parts}
        blocks={blocks}
        categories={categories}
        spotlight={spotlight}
        onPoint={setSpotlight}
      />
    </>
  );
}
