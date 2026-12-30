import type { Block, Category } from "./api";
import { categoryColor, categoryName } from "./categories";
import { cellsOfDay, cellsOfParts, cellsOfWeek, type Cell } from "./cells";
import { partName } from "./facts";
import type { CategoryTotal, Part } from "./parts";
import { formatDuration, formatTime, HOUR, type Period, type Range } from "./time";

const WEAKEST = 0.25;

interface Props {
  range: Range;
  period: Period;
  totals: CategoryTotal[];
  parts: Part[];
  blocks: Block[];
  categories: Category[];
  /** The category to show brighter than the others. */
  spotlight: number | null;
  onPoint: (id: number | null) => void;
}

const NAMES: Record<Period, string> = {
  day: "Through the day",
  week: "Through the week",
  month: "Through the month",
  year: "Through the year",
};

/** Rows of small squares that show when each thing happened. Stronger is more time. */
export function Pattern(props: Props) {
  const { range, period, totals, parts, blocks, categories, spotlight, onPoint } = props;
  const isWeek = period === "week";
  const cells =
    period === "day"
      ? cellsOfDay(blocks, range, totals)
      : isWeek
        ? cellsOfWeek(blocks, parts)
        : cellsOfParts(parts, totals);
  const rows = (isWeek ? parts : totals).map((row, index) => ({
    name: "id" in row ? categoryName(categories, row.id) : partName(row, "week"),
    category: "id" in row ? row.id : null,
    total: row.total,
    cells: cells[index] ?? [],
  }));
  const isFaded = (category: number | null) =>
    spotlight !== null && category !== null && category !== spotlight;
  const hasHours = period === "day" || isWeek;
  const label = ({ start }: Cell) => {
    if (hasHours) return (start - range.start) % HOUR === 0 ? formatTime(start) : "";
    if (period === "year") return partName({ start }, "year").slice(0, 3);
    const date = new Date(start).getDate();
    return date === 1 || date % 5 === 0 ? String(date) : "";
  };
  const labels = (cells[0] ?? []).map(label);
  const every = labels.filter(Boolean).length > 12 ? 2 : 1;
  const shown = new Set(labels.filter(Boolean).filter((_, index) => index % every === 0));
  return (
    <section className="card pattern" aria-label={NAMES[period]}>
      <header>
        <h2>{NAMES[period]}</h2>
      </header>
      {rows.map(({ name, category: own, total, cells: row }) => (
        <div
          key={name}
          className={isFaded(own) ? "pattern-row faded" : "pattern-row"}
          onPointerEnter={() => {
            onPoint(own);
          }}
          onPointerLeave={() => {
            onPoint(null);
          }}
        >
          <span className="found">
            {own !== null && <span className="swatch" style={{ background: categoryColor(own) }} />}
            {name}
          </span>
          <span className="cells">
            {row.map(({ start, category, strength }) => (
              <span
                key={start}
                className={own === null && isFaded(category) ? "faded" : undefined}
                style={
                  strength > 0
                    ? {
                        background: categoryColor(category),
                        opacity: WEAKEST + strength * (1 - WEAKEST),
                      }
                    : undefined
                }
              />
            ))}
          </span>
          <span className="number">{total > 0 ? formatDuration(total) : "–"}</span>
        </div>
      ))}
      <div className="pattern-row" aria-hidden="true">
        <span />
        <span className="cells labels">
          {labels.map((text, index) => (
            <span key={index}>{shown.has(text) ? text : ""}</span>
          ))}
        </span>
        <span />
      </div>
    </section>
  );
}
