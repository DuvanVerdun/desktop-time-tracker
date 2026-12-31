import { categoryColor } from "./categories";
import type { CategoryTotal } from "./parts";

interface Props {
  totals: CategoryTotal[];
  /** The time that fills the whole width. */
  whole: number;
  /** The category to show brighter than the others. */
  spotlight: number | null;
}

/** One line divided into categories. The names and times are always next to it. */
export function Split({ totals, whole, spotlight }: Props) {
  return (
    <div className="split" aria-hidden="true">
      {totals
        .filter(({ total }) => total > 0)
        .map(({ id, total }) => (
          <span
            key={id}
            style={{
              width: `${String((total / whole) * 100)}%`,
              background: categoryColor(id),
              opacity: spotlight === null || spotlight === id ? 1 : 0.2,
            }}
          />
        ))}
    </div>
  );
}
