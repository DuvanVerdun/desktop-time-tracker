import type { Category } from "./api";
import { formatShare } from "./Bars";
import { categoryColor, categoryName } from "./categories";
import type { CategoryTotal } from "./parts";
import { formatDuration } from "./time";

interface Props {
  totals: CategoryTotal[];
  categories: Category[];
  active: number;
  /** The category that stays bright after the pointer leaves. */
  chosen: number | null;
  onPoint: (id: number | null) => void;
  onChoose: (id: number | null) => void;
}

/** The time of each category. Pointing at one makes the others darker in every chart. */
export function Legend({ totals, categories, active, chosen, onPoint, onChoose }: Props) {
  return (
    <ul className="legend" aria-label="Categories">
      {totals.map(({ id, total }) => (
        <li key={id}>
          <button
            aria-pressed={chosen === id}
            onPointerEnter={() => {
              onPoint(id);
            }}
            onPointerLeave={() => {
              onPoint(null);
            }}
            onClick={() => {
              onChoose(chosen === id ? null : id);
            }}
          >
            <span className="swatch" style={{ background: categoryColor(id) }} />
            <span className="found">{categoryName(categories, id)}</span>
            <strong>{formatDuration(total)}</strong>
            <span className="when">{formatShare(total / active)}</span>
            <span
              className="share"
              style={{ width: `${String((total / active) * 100)}%`, background: categoryColor(id) }}
            />
          </button>
        </li>
      ))}
    </ul>
  );
}
