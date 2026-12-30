import { useState } from "react";
import type { Category } from "./api";
import { categoryColor, categoryName } from "./categories";
import { partName } from "./facts";
import type { Part } from "./parts";
import { formatDuration, HOUR, MINUTE, type Period, type Range } from "./time";

interface Props {
  period: Period;
  parts: Part[];
  categories: Category[];
  /** The category to show brighter than the others. */
  spotlight: number | null;
  /** Null when there is nothing closer to show. */
  onPart: ((part: Range) => void) | null;
}

function describe(part: Part, categories: Category[]): string {
  const [most] = part.categories.toSorted((a, b) => b.total - a.total);
  if (!most) return "Nothing recorded";
  return `${formatDuration(part.total)}, mostly ${categoryName(categories, most.id)}`;
}

function shownParts(period: Period, parts: Part[]): Part[] {
  if (period !== "day") return parts;
  const isUsed = ({ total }: Part) => total > 0;
  return parts.slice(parts.findIndex(isUsed), parts.findLastIndex(isUsed) + 1);
}

/** One column per hour or day, split by category. Pointing at one tells its time. */
export function Columns({ period, parts, categories, spotlight, onPart }: Props) {
  const [pointed, setPointed] = useState<number | null>(null);
  const shown = shownParts(period, parts);
  const part = shown.find(({ start }) => start === pointed);
  const top = period === "day" ? HOUR : Math.max(...shown.map(({ total }) => total), HOUR);
  return (
    <section className="card columns" aria-label="Rhythm">
      <header>
        <h2>{part ? partName(part, period) : period === "day" ? "Hour by hour" : "Day by day"}</h2>
        <span className="when">{part && describe(part, categories)}</span>
      </header>
      <div className="plot-columns">
        {shown.map((column) => (
          <button
            key={column.start}
            aria-label={`${partName(column, period)}: ${describe(column, categories)}`}
            disabled={!onPart}
            onPointerEnter={() => {
              setPointed(column.start);
            }}
            onPointerLeave={() => {
              setPointed(null);
            }}
            onFocus={() => {
              setPointed(column.start);
            }}
            onBlur={() => {
              setPointed(null);
            }}
            onClick={() => {
              onPart?.(column);
            }}
          >
            <span className="stack">
              {column.categories
                .filter(({ total }) => total >= MINUTE)
                .map(({ id, total }) => (
                  <span
                    key={id}
                    style={{
                      height: `${String((total / top) * 100)}%`,
                      background: categoryColor(id),
                      opacity: spotlight === null || spotlight === id ? 1 : 0.14,
                    }}
                  />
                ))}
            </span>
            <span className="column-name">
              {period === "day"
                ? partName(column, period).slice(0, 2)
                : partName(column, period).slice(0, 3)}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
