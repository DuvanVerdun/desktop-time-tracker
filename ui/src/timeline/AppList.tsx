import { useEffect, useMemo, useRef, useState } from "react";
import { formatDuration, formatTime, lengthOf, MINUTE, type Range } from "../model/time";
import { DayStrip } from "./DayStrip";
import { covers, onPointerOrFocus } from "./pointing";
import { VisitLine } from "./VisitLine";
import { groupShort, type Visit } from "./visits";

const SHORTEST = 2 * MINUTE;

interface Props {
  visits: Visit[];
  /** The hours of the strip. */
  view: Range;
  selected: Visit;
  /** Scrolls to the selected visit at first. */
  opensAtSelected: boolean;
  onSelect: (visit: Visit) => void;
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
  const line = (visit: Visit) => (
    <VisitLine
      visit={visit}
      isSelected={selected.start === visit.start}
      pointed={pointed}
      onPoint={setPointed}
      onSelect={onSelect}
    />
  );
  const showInList = (visit: Visit) => {
    const index = groups.findIndex((group) => group.includes(visit));
    list.current?.children[index]?.scrollIntoView({ block: "center" });
  };
  return (
    <section className="card app-list" aria-label="Apps in order">
      <DayStrip
        visits={visits}
        view={view}
        selected={selected}
        pointed={pointed}
        onPoint={setPointed}
        onSelect={(visit) => {
          onSelect(visit);
          showInList(visit);
        }}
      />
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
                {...onPointerOrFocus(range, setPointed)}
              >
                <span className="visit-time">{formatTime(range.start)}</span>
                <span className="chevron" />
                <strong>{group.length} quick switches</strong>
                <span className="visit-title">
                  {[...new Set(group.map(({ name }) => name))].join(", ")}
                </span>
                <span className="visit-time">{formatDuration(lengthOf(range))}</span>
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
