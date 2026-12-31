import { useCallback, useState } from "react";
import {
  chooseCategories,
  deleteTime,
  excludeApp,
  getTimeline,
  setAwayLabel,
  setTitleFilters,
  type Category,
  type Status,
} from "./api";
import { AppList } from "./AppList";
import { DeleteTime } from "./DeleteTime";
import { DayCards } from "./DayCards";
import { Details } from "./Details";
import { EditCategory } from "./EditCategory";
import { EditLabel } from "./EditLabel";
import type { Mark } from "./lanes";
import { SessionDetails } from "./SessionDetails";
import { longestSession, toSessions } from "./sessions";
import type { Range } from "./time";
import { useLive } from "./useLive";
import { fitTo } from "./view";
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

interface Undo {
  message: string;
  run: () => Promise<unknown>;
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

  if (error) {
    return (
      <p className="notice" role="alert">
        {error}
      </p>
    );
  }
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
  const editors = (chosen: Mark, isActive: boolean) => {
    const label = chosen.blocks[0]?.label ?? "";
    return (
      <>
        {isActive ? (
          <EditCategory
            blocks={chosen.blocks}
            categories={categories}
            onChoose={(choices) => {
              edit(
                chooseCategories(choices).then((previous) => ({
                  message: "The category was changed.",
                  run: () => chooseCategories(previous),
                })),
              );
            }}
          />
        ) : (
          <EditLabel
            key={`${String(chosen.start)} ${label}`}
            label={label}
            onSave={(text) => {
              edit(
                setAwayLabel(chosen, text).then(() => ({
                  message: "The label was changed.",
                  run: () => setAwayLabel(chosen, label),
                })),
              );
            }}
          />
        )}
        <DeleteTime
          key={chosen.start}
          day={day}
          range={chosen}
          onDelete={(range) => {
            edit(deleteTime(range).then(() => null));
            setSelected(null);
          }}
        />
      </>
    );
  };
  return (
    <>
      <div className="tabs views" role="group" aria-label="View">
        {VIEWS.map((name) => (
          <button
            key={name}
            aria-pressed={view === name}
            onClick={() => {
              setView(name);
            }}
          >
            {name}
          </button>
        ))}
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
              {editors(session, session.category !== null)}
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
            {editors(visit, visit.place !== null)}
          </Details>
        </div>
      )}
    </>
  );
}
