import type { ReactNode } from "react";
import { placeName } from "./apps";
import type { Category } from "./api";
import { categoryColor, categoryName } from "./categories";
import { mainCategory, titleTimes, watchingTime, type Mark } from "./lanes";
import { formatDuration, formatTime } from "./time";

const TITLES_SHOWN = 8;

interface Props {
  mark: Mark;
  categories: Category[];
  excluded: string[];
  filters: string[];
  onExclude: (app: string) => void;
  onFilter: (website: string) => void;
  /** Without it, the details stay open. */
  onClose?: (() => void) | undefined;
  /** Ways to change the block. */
  children: ReactNode;
}

/** Everything about the block the user clicked. */
export function Details({
  mark,
  categories,
  excluded,
  filters,
  onExclude,
  onFilter,
  onClose,
  children,
}: Props) {
  const window = mark.blocks[0]?.window ?? null;
  const titles = titleTimes(mark.blocks);
  const watching = watchingTime(mark.blocks);
  const hidden = titles.length - TITLES_SHOWN;
  const isExcluded =
    window !== null &&
    (window.website
      ? filters.includes(window.website)
      : excluded.some((name) => name.toLowerCase() === window.app.toLowerCase()));
  return (
    <section className="card details" aria-label="Details">
      <header>
        <span className="swatch" style={{ background: categoryColor(mainCategory(mark.blocks)) }} />
        <h2>{window ? placeName(window) : "Away"}</h2>
        <span className="when">
          {formatTime(mark.start, true)} to {formatTime(mark.end, true)}
        </span>
        {window &&
          [...new Set(mark.blocks.map(({ category }) => category))].map((id) => (
            <span key={id} className="tag">
              <span className="swatch" style={{ background: categoryColor(id) }} />
              {categoryName(categories, id)}
            </span>
          ))}
        {mark.blocks[0]?.label && <span className="tag">{mark.blocks[0].label}</span>}
        {watching > 0 && <span className="tag">Watching {formatDuration(watching)}</span>}
        <strong>{formatDuration(titles.reduce((sum, { total }) => sum + total, 0))}</strong>
        {window && (
          <button
            disabled={isExcluded}
            onClick={() => {
              if (window.website) onFilter(window.website);
              else onExclude(window.app);
            }}
          >
            {isExcluded
              ? "Not tracked anymore"
              : `Stop tracking this ${window.website ? "website" : "app"}`}
          </button>
        )}
        {onClose && (
          <button aria-label="Close details" onClick={onClose}>
            ✕
          </button>
        )}
      </header>
      {window && (
        <ul>
          {titles.slice(0, TITLES_SHOWN).map(({ title, total }) => (
            <li key={title}>
              <span>{title || "No title"}</span>
              <span className="when">{formatDuration(total)}</span>
            </li>
          ))}
          {hidden > 0 && <li className="when">and {hidden} more. Zoom in to see them.</li>}
        </ul>
      )}
      <div className="edit">{children}</div>
    </section>
  );
}
