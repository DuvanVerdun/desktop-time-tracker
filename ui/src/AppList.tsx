import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { categoryColor } from "./categories";
import "./list.css";
import { mainCategory, titleTimes } from "./lanes";
import { formatDuration, formatTime, ticks, MINUTE, type Range } from "./time";
import { groupShort, type Visit } from "./visits";

const SHORTEST = 2 * MINUTE;
const TIMES_SHOWN = 8;

interface Props {
  visits: Visit[];
  /** The hours of the strip. */
  view: Range;
  selected: Visit;
  /** Scrolls to the selected visit at first. */
  opensAtSelected: boolean;
  onSelect: (visit: Visit) => void;
}

function colorOf(visit: Visit): CSSProperties & Record<"--color", string> {
  return { "--color": categoryColor(mainCategory(visit.blocks)) };
}

function covers(range: Range | null, { start, end }: Range): boolean {
  return range !== null && range.start <= start && end <= range.end;
}

/** One strip with the whole day, and every visit to an app or website below it, in order. */
export function AppList({ visits, view, selected, opensAtSelected, onSelect }: Props) {
  const list = useRef<HTMLOListElement>(null);
  const [pointed, setPointed] = useState<Range | null>(null);
  const groups = useMemo(() => groupShort(visits, SHORTEST), [visits]);
  const [opened, setOpened] = useState(() =>
    groups
      .filter((group) => group.some(({ start }) => start === selected.start))
      .map((group) => group[0]?.start),
  );
  const scrollsAtFirst = useRef(opensAtSelected);
  useEffect(() => {
    if (!scrollsAtFirst.current) return;
    scrollsAtFirst.current = false;
    list.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: "center" });
  }, []);
  const length = view.end - view.start;
  const percent = (time: number) => `${String((time / length) * 100)}%`;
  const pointing = (range: Range) => ({
    onPointerEnter: () => {
      setPointed(range);
    },
    onPointerLeave: () => {
      setPointed(null);
    },
    onFocus: () => {
      setPointed(range);
    },
    onBlur: () => {
      setPointed(null);
    },
  });
  const line = (visit: Visit) => {
    const [main] = titleTimes(visit.blocks);
    return (
      <button
        className={visit.place === null ? "visit away" : "visit"}
        aria-pressed={selected.start === visit.start}
        data-pointed={covers(pointed, visit)}
        style={colorOf(visit)}
        onClick={() => {
          onSelect(visit);
        }}
        {...pointing(visit)}
      >
        <span className="visit-time">{formatTime(visit.start)}</span>
        <span className="swatch" />
        <strong>{visit.name}</strong>
        <span className="visit-title">{main?.title}</span>
        <span className="visit-time">{formatDuration(visit.end - visit.start)}</span>
      </button>
    );
  };
  return (
    <section className="card app-list" aria-label="Apps in order">
      <div className="strip-frame">
        <div className="strip">
          {groups.map((group, index) =>
            group.map((visit) => (
              <span
                key={visit.start}
                className={visit.place === null ? "piece away" : "piece"}
                role="presentation"
                data-faded={pointed !== null && !covers(pointed, visit)}
                data-selected={selected.start === visit.start}
                style={{
                  ...colorOf(visit),
                  left: percent(visit.start - view.start),
                  width: percent(visit.end - visit.start),
                }}
                onPointerEnter={() => {
                  setPointed(visit);
                }}
                onPointerLeave={() => {
                  setPointed(null);
                }}
                onClick={() => {
                  onSelect(visit);
                  list.current?.children[index]?.scrollIntoView({ block: "center" });
                }}
              />
            )),
          )}
        </div>
        <div className="strip-times" aria-hidden="true">
          {ticks(view, TIMES_SHOWN)
            .filter((time) => time < view.end)
            .map((time) => (
              <span key={time} style={{ left: percent(time - view.start) }}>
                {formatTime(time)}
              </span>
            ))}
        </div>
      </div>
      <ol ref={list}>
        {groups.map((group) => {
          const [first] = group;
          const last = group.at(-1);
          if (!first || !last) return null;
          if (group.length === 1) return <li key={first.start}>{line(first)}</li>;
          const range = { start: first.start, end: last.end };
          const isOpen = opened.includes(first.start);
          return (
            <li key={first.start}>
              <button
                className="visit quick"
                aria-expanded={isOpen}
                data-pointed={pointed !== null && covers(range, pointed)}
                onClick={() => {
                  setOpened(
                    isOpen
                      ? opened.filter((start) => start !== first.start)
                      : [...opened, first.start],
                  );
                }}
                {...pointing(range)}
              >
                <span className="visit-time">{formatTime(range.start)}</span>
                <span className="chevron" />
                <strong>{group.length} quick switches</strong>
                <span className="visit-title">
                  {[...new Set(group.map(({ name }) => name))].join(", ")}
                </span>
                <span className="visit-time">{formatDuration(range.end - range.start)}</span>
              </button>
              {isOpen && (
                <ol>
                  {group.map((visit) => (
                    <li key={visit.start}>{line(visit)}</li>
                  ))}
                </ol>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
