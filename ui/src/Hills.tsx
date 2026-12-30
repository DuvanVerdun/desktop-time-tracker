import { useId, useState } from "react";
import type { Block, Category } from "./api";
import { categoryColor, categoryName } from "./categories";
import { partName } from "./facts";
import { hillPath, layersOfParts, pointsOfDay, smooth, toSlopes } from "./skyline";
import type { CategoryTotal, Part } from "./parts";
import { longestSession, sessionTitle, toSessions } from "./sessions";
import { formatDuration, formatTime, HOUR, MINUTE, type Period, type Range } from "./time";
import { fitTo } from "./view";

const WIDTH = 600;
const HEIGHT = 170;
const REFLECTION = 26;
const MOST_LABELS = 7;
const MARGIN = 20 * MINUTE;

interface Props {
  range: Range;
  period: Period;
  totals: CategoryTotal[];
  parts: Part[];
  blocks: Block[];
  categories: Category[];
  /** The category to show brighter than the others. */
  spotlight: number | null;
  onPart: (part: Range) => void;
  onBlock: (block: Block) => void;
}

interface Spot extends Range {
  title: string;
  value: string;
  detail: string;
  category: number;
  open: () => void;
}

/** The skyline of a period. The highest hill is the longest focus, or the busiest day or month. */
export function Hills(props: Props) {
  const { range, period, totals, parts, blocks, categories, spotlight, onPart, onBlock } = props;
  const id = useId();
  const [pointed, setPointed] = useState<Spot | null>(null);
  const isDay = period === "day";
  const strength = (category: number | null) =>
    spotlight === null || spotlight === category ? 1 : 0.18;
  const hours = fitTo(blocks, range);
  const view = isDay ? { start: hours.start - MARGIN, end: hours.end + MARGIN } : range;
  const sessions = isDay ? toSessions(blocks) : [];

  const spots: Spot[] = isDay
    ? sessions.flatMap((session) => {
        const { start, end, category } = session;
        const [first] = session.blocks;
        if (category === null || !first) return [];
        return {
          start,
          end,
          category,
          title: categoryName(categories, category),
          value: formatDuration(end - start),
          detail: `${formatTime(start)} – ${formatTime(end)}, ${sessionTitle(session)}`,
          open: () => {
            onBlock({ ...first, start, end });
          },
        };
      })
    : parts.flatMap((part) => {
        const [main] = part.categories.toSorted((a, b) => b.total - a.total);
        if (!main) return [];
        return {
          start: part.start,
          end: part.end,
          category: main.id,
          title: partName(part, period),
          value: formatDuration(part.total),
          detail: `Mostly ${categoryName(categories, main.id)}, ${formatDuration(main.total)}`,
          open: () => {
            onPart(part);
          },
        };
      });
  const longest = longestSession(sessions);
  const [busiest] = parts.toSorted((a, b) => b.total - a.total);
  const bestStart = isDay ? longest?.start : busiest?.start;
  const best = spots.find(({ start }) => start === bestStart);
  const shown = pointed ?? best;

  const points = isDay ? pointsOfDay(sessions, view) : [];
  const layers = isDay
    ? [
        {
          fill: `url(#${id}-color)`,
          opacity: 1,
          heights: smooth(
            points.map(({ height }) => height),
            3,
          ),
        },
      ]
    : layersOfParts(
        parts,
        totals.map((total) => total.id),
      ).map(({ category, heights }) => ({
        fill: categoryColor(category),
        opacity: strength(category),
        heights,
      }));
  const highest = Math.max(...layers.flatMap(({ heights }) => heights), 0.01);
  const hills = layers
    .map(({ fill, opacity, heights }) => ({
      fill,
      opacity,
      path: hillPath(
        heights.map((height) => height / highest),
        WIDTH,
        HEIGHT,
      ),
    }))
    .toReversed();
  const place = (time: number) => ((time - view.start) / (view.end - view.start)) * 100;
  const headline = isDay ? "Longest focus" : period === "year" ? "Busiest month" : "Busiest day";
  return (
    <section className="card hills" aria-label="When you were active">
      <header>
        <h2>{isDay ? "Focus" : "Active time"}</h2>
      </header>
      <div className="hill-top">
        <span className="when">{pointed ? pointed.title : headline}</span>
        <strong>{shown?.value}</strong>
        <span className="when">
          {shown && !pointed && `${shown.title}. `}
          {shown?.detail}
        </span>
      </div>
      <div className="hill-plot">
        <svg
          viewBox={`0 0 ${String(WIDTH)} ${String(HEIGHT + REFLECTION)}`}
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`${id}-color`} gradientUnits="userSpaceOnUse" x2={WIDTH}>
              {toSlopes(points).flatMap(({ from, to, category }) =>
                [0.35, 0.65].map((share) => (
                  <stop
                    key={`${String(from)} ${String(share)}`}
                    offset={from + (to - from) * share}
                    style={{ stopColor: categoryColor(category), stopOpacity: strength(category) }}
                  />
                )),
              )}
            </linearGradient>
          </defs>
          <g className="hill-glow">
            {hills.map(({ fill, opacity, path }) => (
              <path key={fill} d={path} fill={fill} opacity={opacity} />
            ))}
          </g>
          {hills.map(({ fill, opacity, path }) => (
            <path key={fill} d={path} fill={fill} opacity={opacity} />
          ))}
          <g
            className="hill-reflection"
            transform={`translate(0 ${String(HEIGHT * 1.16)}) scale(1 -.16)`}
          >
            {hills.map(({ fill, opacity, path }) => (
              <path key={fill} d={path} fill={fill} opacity={opacity} />
            ))}
          </g>
        </svg>
        {spots.map((spot) => (
          <button
            key={spot.start}
            className="hill-spot"
            aria-label={`${spot.title}: ${spot.value}, ${spot.detail}`}
            style={{
              left: `${String(place(spot.start))}%`,
              width: `${String(place(spot.end) - place(spot.start))}%`,
            }}
            onPointerEnter={() => {
              setPointed(spot);
            }}
            onPointerLeave={() => {
              setPointed(null);
            }}
            onClick={spot.open}
          />
        ))}
      </div>
      <Axis period={period} parts={parts} view={view} />
    </section>
  );
}

function Axis({ period, parts, view }: { period: Period; parts: Part[]; view: Range }) {
  const labels =
    period === "day"
      ? hoursIn(view).map((hour) => ({
          at: (hour - view.start) / (view.end - view.start),
          text: formatTime(hour),
        }))
      : parts.map((part, index) => ({
          at: (index + 0.5) / parts.length,
          text:
            period === "month"
              ? String(new Date(part.start).getDate())
              : partName(part, period).slice(0, 3),
        }));
  const every = period === "year" ? 1 : Math.ceil(labels.length / MOST_LABELS);
  return (
    <div className="hill-times" aria-hidden="true">
      {labels
        .filter((_, index) => index % every === 0)
        .map(({ at, text }) => (
          <span key={text} style={{ left: `${String(at * 100)}%` }}>
            {text}
          </span>
        ))}
    </div>
  );
}

function hoursIn({ start, end }: Range): number[] {
  const first = Math.ceil(start / HOUR) * HOUR;
  return Array.from(
    { length: Math.floor((end - first) / HOUR) + 1 },
    (_, index) => first + index * HOUR,
  );
}
