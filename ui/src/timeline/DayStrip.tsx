import { formatTime, lengthOf, ticks, type Range } from "../model/time";
import { covers, onPointer, type OnPoint } from "./pointing";
import { visitColor } from "./visitColor";
import type { Visit } from "./visits";

const TIMES_SHOWN = 8;

interface Props {
  visits: Visit[];
  /** The hours of the strip. */
  view: Range;
  selected: Visit;
  pointed: Range | null;
  onPoint: OnPoint;
  onSelect: (visit: Visit) => void;
}

/** The whole day as one line, with a piece per visit. */
export function DayStrip({ visits, view, selected, pointed, onPoint, onSelect }: Props) {
  const percent = (time: number) => `${String((time / lengthOf(view)) * 100)}%`;
  return (
    <div className="strip-frame">
      <div className="strip">
        {visits.map((visit) => (
          <span
            key={visit.start}
            className={visit.place === null ? "piece away" : "piece"}
            role="presentation"
            data-faded={pointed !== null && !covers(pointed, visit)}
            data-selected={selected.start === visit.start}
            style={{
              ...visitColor(visit),
              left: percent(visit.start - view.start),
              width: percent(lengthOf(visit)),
            }}
            onClick={() => {
              onSelect(visit);
            }}
            {...onPointer(visit, onPoint)}
          />
        ))}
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
  );
}
