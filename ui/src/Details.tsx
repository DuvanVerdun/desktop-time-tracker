import { appColor } from "./apps";
import { titleTimes, watchingTime, type Mark } from "./lanes";
import { formatDuration, formatTime } from "./time";

const TITLES_SHOWN = 8;

interface Props {
  mark: Mark;
  excluded: string[];
  onExclude: (app: string) => void;
  onClose: () => void;
}

/** Everything about the block the user clicked. */
export function Details({ mark, excluded, onExclude, onClose }: Props) {
  const app = mark.blocks[0]?.window?.app ?? null;
  const titles = titleTimes(mark.blocks);
  const watching = watchingTime(mark.blocks);
  const hidden = titles.length - TITLES_SHOWN;
  const isExcluded =
    app !== null && excluded.some((name) => name.toLowerCase() === app.toLowerCase());
  return (
    <section className="card details" aria-label="Details">
      <header>
        <span className="swatch" style={{ background: appColor(app) }} />
        <h2>{mark.blocks[0]?.window?.name ?? "Away"}</h2>
        <span className="when">
          {formatTime(mark.start, true)} to {formatTime(mark.end, true)}
        </span>
        {watching > 0 && <span className="tag">Watching {formatDuration(watching)}</span>}
        <strong>{formatDuration(titles.reduce((sum, { total }) => sum + total, 0))}</strong>
        {app !== null && (
          <button
            disabled={isExcluded}
            onClick={() => {
              onExclude(app);
            }}
          >
            {isExcluded ? "Not tracked anymore" : "Stop tracking this app"}
          </button>
        )}
        <button aria-label="Close details" onClick={onClose}>
          ✕
        </button>
      </header>
      {app !== null && (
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
    </section>
  );
}
