import { useCallback, useState } from "react";
import { excludeApp, getTimeline, setTitleFilters, type Category, type Status } from "../api";
import type { Mark } from "../model/lanes";
import { longestSession, toSessions } from "../model/sessions";
import type { Range } from "../model/time";
import { fitTo } from "../model/view";
import { Choice } from "../shared/Choice";
import { Problem } from "../shared/Problem";
import { useLive } from "../shared/useLive";
import { AppList } from "./AppList";
import { DayCards } from "./DayCards";
import { Details } from "./Details";
import { EditBlocks, type Undo } from "./EditBlocks";
import { SessionDetails } from "./SessionDetails";
import { findVisit, longestVisit, toVisits, type Place } from "./visits";

const VIEWS = ["Sessions", "By app"] as const;

/** What to show at first in the timeline. */
export interface Focus extends Range {
  /** One app or website. Without it, the session at that time is shown. */
  place?: string | null;
}

interface Props {
  day: Range;
  status: Status | null;
  categories: Category[];
  /** What to show at first, if something was chosen elsewhere. */
  focus: Focus | null;
  onChange: (action: Promise<unknown>) => void;
}

/** The tab that shows one day as a timeline, and where it can be changed. */
export function TimelineTab({ day, status, categories, focus, onChange }: Props) {
  const { start, end } = day;
  const {
    data: blocks,
    error,
    reload,
  } = useLive(useCallback(() => getTimeline(start, end), [start, end]));
  const [view, setView] = useState<(typeof VIEWS)[number]>(
    focus?.place === undefined ? "Sessions" : "By app",
  );
  const [selected, setSelected] = useState<Place | null>(
    focus?.place === undefined ? null : { ...focus, place: focus.place },
  );
  const [moment, setMoment] = useState(focus && (focus.start + focus.end) / 2);
  const [undo, setUndo] = useState<Undo | null>(null);

  if (error) return <Problem text={error} />;
  if (!blocks) return null;
  if (blocks.length === 0) return <p className="empty">Nothing was recorded on this day.</p>;

  const visits = toVisits(blocks);
  const found = selected && findVisit(visits, selected);
  const visit = found ?? longestVisit(visits) ?? visits[0];
  const edit = (action: Promise<Undo | null>) => {
    onChange(
      action.then((next) => {
        setUndo(next);
        reload();
      }),
    );
  };
  const sessions = toSessions(blocks);
  const session =
    sessions.find(({ start, end }) => moment !== null && start <= moment && moment < end) ??
    longestSession(sessions);
  const editorsOf = (mark: Mark, isActive: boolean) => (
    <EditBlocks day={day} mark={mark} isActive={isActive} categories={categories} onEdit={edit} />
  );
  return (
    <>
      <div className="views">
        <Choice label="View" options={VIEWS} chosen={view} onChoose={setView} />
      </div>
      {undo && (
        <p className="notice line" role="status">
          {undo.message}
          <button
            onClick={() => {
              edit(undo.run().then(() => null));
            }}
          >
            Undo
          </button>
        </p>
      )}
      {view === "Sessions" && (
        <div className="day-view">
          <div className="card">
            <DayCards
              sessions={sessions}
              view={fitTo(blocks, day)}
              categories={categories}
              selected={session}
              onSelect={({ start, end }) => {
                setMoment((start + end) / 2);
              }}
            />
          </div>
          {session && (
            <SessionDetails session={session} categories={categories}>
              {editorsOf(session, session.category !== null)}
            </SessionDetails>
          )}
        </div>
      )}
      {view === "By app" && visit && (
        <div className="day-view">
          <AppList
            visits={visits}
            view={fitTo(blocks, day)}
            selected={visit}
            opensAtSelected={found !== null}
            onSelect={setSelected}
          />
          <Details
            mark={visit}
            categories={categories}
            excluded={status?.excludedApps ?? []}
            filters={status?.titleFilters ?? []}
            onFilter={(website) => {
              onChange(setTitleFilters([...(status?.titleFilters ?? []), website]));
            }}
            onExclude={(app) => {
              onChange(excludeApp(app));
            }}
          >
            {editorsOf(visit, visit.place !== null)}
          </Details>
        </div>
      )}
    </>
  );
}
