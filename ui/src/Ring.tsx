import { Fragment, useState, type CSSProperties, type ReactNode } from "react";
import type { Block, Category } from "./api";
import { placeName } from "./apps";
import { categoryColor, categoryName } from "./categories";
import { partName } from "./facts";
import { mainCategory, toRuns, type Mark } from "./lanes";
import type { Part } from "./parts";
import { arcPath, pointAt, turnOf } from "./arcs";
import { formatDuration, formatTime, HOUR, MINUTE, type Period, type Range } from "./time";

const OUTER = 200;
const INNER = 104;
const DAY_WIDTH = 34;
const LONGEST_GAP = MINUTE;
const GAP = 0.0012;

interface Props {
  period: Period;
  parts: Part[];
  blocks: Block[];
  categories: Category[];
  /** The category to show brighter than the others. */
  spotlight: number | null;
  onPart: (part: Range) => void;
  onBlock: (block: Block) => void;
  /** What the middle shows until something is pointed at. */
  children: ReactNode;
}

interface Pointed {
  title: string;
  value: string;
  detail: string;
}

/**
 * The period as a clock. A day is one ring of 24 hours, a week has one ring per day, and months
 * and years have one ray per day or month.
 */
export function Ring(props: Props) {
  const { period, parts, blocks, categories, spotlight, onPart, onBlock, children } = props;
  const [pointed, setPointed] = useState<Pointed | null>(null);
  const shade = (id: number | null): CSSProperties => ({
    stroke: categoryColor(id),
    opacity: spotlight === null || spotlight === id ? 1 : 0.14,
  });
  const leave = () => {
    setPointed(null);
  };

  const pointAtMark = (mark: Mark) => {
    const places = new Set(mark.blocks.map(({ window }) => window && placeName(window)));
    setPointed({
      title: categoryName(categories, mainCategory(mark.blocks) ?? 0),
      value: formatDuration(mark.end - mark.start),
      detail: `${formatTime(mark.start)} – ${formatTime(mark.end)}, ${[...places].slice(0, 2).join(", ")}`,
    });
  };

  const dayRing = (day: Range, radius: number, width: number) => (
    <Fragment key={day.start}>
      <circle className="track" r={radius} strokeWidth={width} />
      {toRuns(
        blocks.filter(({ start }) => start >= day.start && start < day.end),
        LONGEST_GAP,
      ).map((mark) => (
        <path
          key={mark.start}
          className="arc"
          d={arcPath(turnOf(mark.start, day), turnOf(mark.end, day) - GAP, radius)}
          strokeWidth={width}
          style={shade(mainCategory(mark.blocks))}
          onPointerEnter={() => {
            pointAtMark(mark);
          }}
          onPointerLeave={leave}
          onClick={() => {
            const [block] = mark.blocks;
            if (period === "day" && block) onBlock(block);
            else onPart(day);
          }}
        />
      ))}
    </Fragment>
  );

  const longest = Math.max(...parts.map(({ total }) => total), 1);
  const rays = parts.map((part, index) => {
    const turn = (index + 0.5) / parts.length;
    const width = ((2 * Math.PI * INNER) / parts.length) * 0.62;
    const reach = (total: number) => INNER + (total / longest) * (OUTER - INNER);
    let before = 0;
    return (
      <g
        key={part.start}
        className="ray"
        onPointerEnter={() => {
          setPointed({
            title: partName(part, period),
            value: formatDuration(part.total),
            detail: "of active time",
          });
        }}
        onPointerLeave={leave}
        onClick={() => {
          onPart(part);
        }}
      >
        <Ray turn={turn} from={INNER} to={OUTER} width={width} className="track" />
        {part.categories.map(({ id, total }) => {
          const from = reach(before);
          before += total;
          return (
            <Ray
              key={id}
              turn={turn}
              from={from}
              to={reach(before) - 1}
              width={width}
              style={shade(id)}
            />
          );
        })}
      </g>
    );
  });

  const day = { start: parts[0]?.start ?? 0, end: parts.at(-1)?.end ?? 1 };
  const weekWidth = (OUTER - INNER) / 7 - 3;
  return (
    <div className="ring">
      <svg viewBox="-232 -232 464 464" role="img" aria-label="When you were active">
        {period === "day" && (
          <>
            <g className="glow" aria-hidden="true">
              {dayRing(day, OUTER - DAY_WIDTH / 2, DAY_WIDTH)}
            </g>
            {dayRing(day, OUTER - DAY_WIDTH / 2, DAY_WIDTH)}
          </>
        )}
        {period === "week" &&
          parts.map((part, index) => {
            const radius = INNER + (index + 0.5) * (weekWidth + 3);
            return (
              <Fragment key={part.start}>
                {dayRing(part, radius, weekWidth)}
                <text className="day-name" y={-radius}>
                  {partName(part, period).slice(0, 1)}
                </text>
              </Fragment>
            );
          })}
        {(period === "month" || period === "year") && rays}
        <Labels period={period} parts={parts} />
      </svg>
      <div className="middle">
        {pointed ? (
          <>
            <span className="when">{pointed.title}</span>
            <strong>{pointed.value}</strong>
            <span className="when">{pointed.detail}</span>
          </>
        ) : (
          children
        )}
      </div>
    </div>
  );
}

interface RayProps {
  turn: number;
  from: number;
  to: number;
  width: number;
  className?: string;
  style?: CSSProperties;
}

function Ray({ turn, from, to, width, ...look }: RayProps) {
  if (to <= from) return null;
  const start = pointAt(turn, from);
  const end = pointAt(turn, to);
  return <line x1={start.x} y1={start.y} x2={end.x} y2={end.y} strokeWidth={width} {...look} />;
}

function Labels({ period, parts }: { period: Period; parts: Part[] }) {
  const hours = [0, 3, 6, 9, 12, 15, 18, 21];
  const labels =
    period === "day" || period === "week"
      ? hours.map((hour) => ({
          turn: hour / 24,
          text: formatTime((parts[0]?.start ?? 0) + hour * HOUR).slice(0, 2),
        }))
      : parts.map((part, index) => ({
          turn: (index + 0.5) / parts.length,
          text: period === "year" ? partName(part, period).slice(0, 3) : String(index + 1),
        }));
  return labels
    .filter((_, index) => period !== "month" || index % 5 === 0)
    .map(({ turn, text }) => {
      const { x, y } = pointAt(turn, OUTER + 18);
      return (
        <text key={text} x={x} y={y}>
          {text}
        </text>
      );
    });
}
