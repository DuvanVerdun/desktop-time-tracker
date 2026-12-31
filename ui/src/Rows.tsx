import type { Part } from "./parts";
import { Split } from "./Split";
import { formatDuration, type Range } from "./time";

interface Props {
  /** Weeks or months. */
  parts: Part[];
  nameOf: (part: Range) => string;
  /** The category to show brighter than the others. */
  spotlight: number | null;
  onPart: (part: Range) => void;
}

/** One line per week or month, split by category. Longer ones have more time. */
export function Rows({ parts, nameOf, spotlight, onPart }: Props) {
  const longest = Math.max(...parts.map(({ total }) => total), 1);
  return (
    <div className="rows-of-time">
      {parts.map((part) => (
        <button
          key={part.start}
          disabled={part.total === 0}
          onClick={() => {
            onPart(part);
          }}
        >
          <span>{nameOf(part)}</span>
          <Split totals={part.categories} whole={longest} spotlight={spotlight} />
          <span className="number">{part.total > 0 ? formatDuration(part.total) : "–"}</span>
        </button>
      ))}
    </div>
  );
}
