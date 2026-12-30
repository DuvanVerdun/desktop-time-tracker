import type { Block, Category } from "./api";
import { Bars } from "./Bars";
import type { Calendar } from "./calendar";
import { categoryColor, categoryName } from "./categories";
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
export function OverviewTab({ range, period, calendar, categories }: OverviewProps) {
  const { data, error } = usePeriodData(range, period, calendar);
  if (error) {
    return (
      <p className="notice" role="alert">
        {error}
      </p>
    );
  }
  if (!data) return null;
  const { totals } = data;
  if (totals.places.length === 0) {
    return <p className="empty">Nothing was recorded in this time.</p>;
  }
  const active = totals.places.reduce((sum, { total }) => sum + total, 0);
  return (
    <>
      <section className="card" aria-label="Totals">
        <p className="hero">
          <strong>{formatDuration(active)}</strong> <span className="when">of active time</span>{" "}
          <Trend calendar={calendar} range={range} period={period} active={active} />
        </p>
        <Bars
          title="Categories"
          whole={active}
          bars={totals.categories.map(({ id, total }) => ({
            key: String(id),
            name: categoryName(categories, id),
            color: categoryColor(id),
            total,
          }))}
        />
      </section>
      <Ranking totals={totals} categories={categories} active={active} />
    </>
  );
}
