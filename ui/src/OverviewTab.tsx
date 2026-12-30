import type { Block, Category } from "./api";
import type { Calendar } from "./calendar";
import { Donut } from "./Donut";
import { Hills } from "./Hills";
import { Pattern } from "./Pattern";
import { Ranking } from "./Ranking";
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
  return (
    <>
      <div className="pair">
        <Hills
          range={range}
          period={period}
          totals={totals.categories}
          parts={parts}
          blocks={blocks}
          categories={categories}
          onPart={onPart}
          onBlock={onBlock}
        />
        <section className="card" aria-label="Totals">
          <header>
            <h2>Activities</h2>
            <Trend calendar={calendar} range={range} period={period} active={active} />
          </header>
          <Donut totals={totals.categories} categories={categories} active={active}>
            <span className="when">Active</span>
            <strong>{formatDuration(active)}</strong>
          </Donut>
        </section>
      </div>
      <Pattern
        range={range}
        period={period}
        totals={totals.categories}
        parts={parts}
        blocks={blocks}
        categories={categories}
      />
      <Ranking totals={totals} categories={categories} active={active} />
    </>
  );
}
