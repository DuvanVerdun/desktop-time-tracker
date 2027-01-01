import type { ReactNode } from "react";
import type { Category } from "../api";
import { categoryName } from "../model/categories";
import { mainCategory, titleTimes, toLanes } from "../model/lanes";
import { sessionTitle, type Session } from "../model/sessions";
import { sum } from "../model/sums";
import { formatDuration, formatTime, lengthOf } from "../model/time";
import { Bars } from "../shared/Bars";
import { Swatch } from "../shared/Swatch";

const PLACES_SHOWN = 5;
const TITLES_SHOWN = 4;

interface Props {
  session: Session;
  categories: Category[];
  /** Ways to change the session. */
  children: ReactNode;
}

/** What happened in one session. */
export function SessionDetails({ session, categories, children }: Props) {
  const { start, end, blocks, category } = session;
  const lanes = toLanes(blocks);
  const titles = titleTimes(blocks).filter(({ title }) => title);
  return (
    <aside className="card session-details" aria-label="Session">
      <h2>{sessionTitle(session)}</h2>
      <p className="line">
        {category !== null && (
          <span className="tag">
            <Swatch category={category} />
            {categoryName(categories, category)}
          </span>
        )}
        <span className="tag">
          {formatTime(start)} – {formatTime(end)}
        </span>
        <span className="tag">{formatDuration(lengthOf(session))}</span>
      </p>
      {category !== null && (
        <>
          <h3>Used</h3>
          <Bars
            title="Used in this session"
            whole={sum(lanes.map(({ total }) => total))}
            bars={lanes.slice(0, PLACES_SHOWN).map((lane) => ({
              key: lane.place ?? "",
              name: lane.name,
              category: mainCategory(lane.blocks),
              total: lane.total,
            }))}
          />
          {titles.length > 0 && (
            <>
              <h3>What was open</h3>
              <ul className="steps">
                {titles.slice(0, TITLES_SHOWN).map(({ title }) => (
                  <li key={title}>{title}</li>
                ))}
              </ul>
            </>
          )}
        </>
      )}
      <div className="edit">{children}</div>
    </aside>
  );
}
