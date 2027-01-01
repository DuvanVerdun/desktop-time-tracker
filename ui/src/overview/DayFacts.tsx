import type { Category } from "../api";
import { categoryName } from "../model/categories";
import { formatDuration } from "../model/time";
import { Swatch } from "../shared/Swatch";
import { partName } from "./facts";
import { longestFirst, type Part } from "./parts";
import { Split } from "./Split";

const SHOWN = 4;

interface Props {
  day: Part;
  categories: Category[];
  isBusiest: boolean;
}

/** One day of a month, with its main categories. */
export function DayFacts({ day, categories, isBusiest }: Props) {
  return (
    <div className="day-facts">
      <span className="when">
        {isBusiest && "Busiest day, "}
        {partName(day, "month")}
      </span>
      <strong>{formatDuration(day.total)}</strong>
      <Split totals={day.categories} whole={day.total} spotlight={null} />
      <ul>
        {longestFirst(day.categories)
          .slice(0, SHOWN)
          .map(({ id, total }) => (
            <li key={id}>
              <Swatch category={id} />
              {categoryName(categories, id)}
              <span className="number when">{formatDuration(total)}</span>
            </li>
          ))}
      </ul>
    </div>
  );
}
