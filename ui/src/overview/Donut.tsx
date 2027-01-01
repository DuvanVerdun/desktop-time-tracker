import { useId, type ReactNode } from "react";
import type { Category } from "../api";
import { categoryColor, categoryName, isFaded } from "../model/categories";
import { sum } from "../model/sums";
import { formatDuration } from "../model/time";
import { formatShare } from "../shared/Bars";
import { arcPath, pointAt, spread } from "./arcs";
import { leadersOf } from "./leaders";
import type { CategoryTotal } from "./parts";

const RADIUS = 96;
const THICKNESS = 44;
const OUTSIDE = RADIUS + THICKNESS / 2;
const GAP = 0.006;
const LABEL_HEIGHT = 40;
const LABEL_X = OUTSIDE + 26;
const LOWEST_LABEL = 142;
const LEADERS = { radius: OUTSIDE + 6, labelX: LABEL_X - 4 };

interface Props {
  totals: CategoryTotal[];
  categories: Category[];
  active: number;
  /** The category to show brighter than the others. */
  spotlight: number | null;
  onPoint: (id: number | null) => void;
  /** What the middle shows until something is pointed at. */
  children: ReactNode;
}

/** The categories of a period as one circle, with their names next to them. */
export function Donut(props: Props) {
  const { totals, categories, active, spotlight, onPoint, children } = props;
  const id = useId();
  const used = totals.filter(({ total }) => total > 0);
  const slices = used.map(({ id: category, total }, index) => {
    const from = sum(used.slice(0, index).map((slice) => slice.total)) / active;
    const gap = used.length > 1 ? GAP : 0;
    const to = from + Math.max(total / active - gap, 0.002);
    const middle = (from + to) / 2;
    return { category, total, index, from, to, middle, isRight: middle < 0.5 };
  });
  const labels = [true, false].flatMap((isRight) => {
    const side = slices
      .filter((slice) => slice.isRight === isRight)
      .map((slice) => ({ ...slice, turn: isRight ? slice.middle : 1 - slice.middle }))
      .toSorted((a, b) => a.turn - b.turn);
    const places = spread(
      side.map(({ turn }) => pointAt(turn, LEADERS.radius).y),
      LABEL_HEIGHT,
      LOWEST_LABEL,
    );
    const placed = side.map((slice, index) => ({ ...slice, labelY: places[index] ?? 0 }));
    const leaders = leadersOf(placed, LEADERS);
    return placed.map((slice, index) => ({ ...slice, leader: leaders[index] ?? [] }));
  });
  const chosen = slices.find(({ category }) => category === spotlight);
  return (
    <div className="donut">
      <svg viewBox="-262 -162 524 324" role="img" aria-label="Time per category">
        <defs>
          {slices.map(({ category, from, to, index }) => {
            const start = pointAt(from, RADIUS);
            const end = pointAt(Math.min(to, from + 0.5), RADIUS);
            return (
              <linearGradient
                key={category}
                id={`${id}-${String(index)}`}
                gradientUnits="userSpaceOnUse"
                x1={start.x}
                y1={start.y}
                x2={end.x}
                y2={end.y}
              >
                <stop style={{ stopColor: categoryColor(category) }} />
                <stop
                  offset="1"
                  style={{
                    stopColor: `color-mix(in oklab, ${categoryColor(category)} 74%, var(--tint))`,
                  }}
                />
              </linearGradient>
            );
          })}
        </defs>
        {slices.map(({ category, from, to, index }) => (
          <path
            key={category}
            className="slice"
            d={arcPath(from, to, RADIUS)}
            fill="none"
            stroke={`url(#${id}-${String(index)})`}
            strokeWidth={THICKNESS}
            opacity={isFaded(category, spotlight) ? 0.3 : 1}
            onPointerEnter={() => {
              onPoint(category);
            }}
            onPointerLeave={() => {
              onPoint(null);
            }}
          />
        ))}
        {labels.map(({ category, total, labelY, isRight, leader }) => {
          const side = isRight ? 1 : -1;
          return (
            <g key={category} textAnchor={isRight ? "start" : "end"}>
              <polyline
                className="leader"
                points={leader.map(({ x, y }) => `${String(side * x)},${String(y)}`).join(" ")}
                style={{ stroke: categoryColor(category) }}
              />
              <text className="slice-name" x={side * LABEL_X} y={labelY - 1}>
                {categoryName(categories, category)}
              </text>
              <text x={side * LABEL_X} y={labelY + 15}>
                {formatDuration(total)}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="middle">
        {chosen ? (
          <>
            <span className="when">{categoryName(categories, chosen.category)}</span>
            <strong>{formatShare(chosen.total / active)}</strong>
          </>
        ) : (
          children
        )}
      </div>
    </div>
  );
}
