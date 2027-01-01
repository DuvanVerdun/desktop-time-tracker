import { titleTimes } from "../model/lanes";
import { formatDuration, formatTime, lengthOf, type Range } from "../model/time";
import { covers, onPointerOrFocus, type OnPoint } from "./pointing";
import { visitColor } from "./visitColor";
import type { Visit } from "./visits";

interface Props {
  visit: Visit;
  isSelected: boolean;
  pointed: Range | null;
  onPoint: OnPoint;
  onSelect: (visit: Visit) => void;
}

/** One line of the list: when, what and for how long. */
export function VisitLine({ visit, isSelected, pointed, onPoint, onSelect }: Props) {
  const [main] = titleTimes(visit.blocks);
  return (
    <button
      className={visit.place === null ? "visit away" : "visit"}
      aria-pressed={isSelected}
      data-pointed={covers(pointed, visit)}
      style={visitColor(visit)}
      onClick={() => {
        onSelect(visit);
      }}
      {...onPointerOrFocus(visit, onPoint)}
    >
      <span className="visit-time">{formatTime(visit.start)}</span>
      <span className="swatch" />
      <strong>{visit.name}</strong>
      <span className="visit-title">{main?.title}</span>
      <span className="visit-time">{formatDuration(lengthOf(visit))}</span>
    </button>
  );
}
