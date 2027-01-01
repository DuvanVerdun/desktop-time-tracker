import type { Block, Category } from "../api";
import { categoryColor, categoryName, isFaded } from "../model/categories";
import { formatDuration, formatTime, HOUR, type Period, type Range } from "../model/time";
import { Swatch } from "../shared/Swatch";
import { cellsOfDay, cellsOfParts, type Cell } from "./cells";
import { partName } from "./facts";
import type { CategoryTotal, Part } from "./parts";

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

/** One row of small squares per category, that show when it happened. Stronger is more time. */
export function Pattern(props: Props) {
  const { range, period, totals, parts, blocks, categories, spotlight, onPoint } = props;
  const rows = period === "day" ? cellsOfDay(blocks, range, totals) : cellsOfParts(parts, totals);
  const label = ({ start }: Cell) => {
    if (period === "day") return (start - range.start) % HOUR === 0 ? formatTime(start) : "";
    if (period !== "month") return partName({ start }, period).slice(0, 3);
    const date = new Date(start).getDate();
    return date === 1 || date % 5 === 0 ? String(date) : "";
  };
  const labels = (rows[0] ?? []).map(label);
  const every = labels.filter(Boolean).length > 12 ? 2 : 1;
  const shown = new Set(labels.filter(Boolean).filter((_, index) => index % every === 0));
  const name = `Through the ${period}`;
  return (
    <section className="card pattern" aria-label={name}>
      <header>
        <h2>{name}</h2>
      </header>
      {totals.map(({ id, total }, index) => (
        <div
          key={id}
          className={isFaded(id, spotlight) ? "pattern-row faded" : "pattern-row"}
          onPointerEnter={() => {
            onPoint(id);
          }}
          onPointerLeave={() => {
            onPoint(null);
          }}
        >
          <span className="found">
            <Swatch category={id} />
            {categoryName(categories, id)}
          </span>
          <span className="cells">
            {rows[index]?.map(({ start, strength }) => (
              <span
                key={start}
                style={
                  strength > 0
                    ? {
                        background: categoryColor(id),
                        opacity: WEAKEST + strength * (1 - WEAKEST),
                      }
                    : undefined
                }
              />
            ))}
          </span>
          <span className="number">{formatDuration(total)}</span>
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
