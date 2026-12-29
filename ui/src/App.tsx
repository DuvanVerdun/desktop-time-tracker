import { useState } from "react";
import { excludeApp, includeApp, setCountVideos, setPaused } from "./api";
import { Chart } from "./Chart";
import { CountVideos } from "./CountVideos";
import { DayPicker } from "./DayPicker";
import { Details } from "./Details";
import { ExcludedApps } from "./ExcludedApps";
import type { Mark } from "./lanes";
import type { Range } from "./time";
import { useToday } from "./useToday";
import { useTimeline } from "./useTimeline";
import { fitTo } from "./view";

/** The whole page. */
export function App() {
  const today = useToday();
  const [day, setDay] = useState(today);
  const [chosenView, setChosenView] = useState<Range | null>(null);
  const [selected, setSelected] = useState<Mark | null>(null);
  const { blocks, status, error, change } = useTimeline(day);
  const view = chosenView ?? fitTo(blocks ?? [], day);

  const showDay = (next: Range) => {
    setDay(next);
    setChosenView(null);
    setSelected(null);
  };

  return (
    <main>
      <header className="top">
        <h1>
          {new Date(day.start).toLocaleDateString("en-GB", {
            weekday: "long",
            day: "numeric",
            month: "long",
          })}
        </h1>
        <DayPicker day={day} today={today} onChange={showDay} />
        {status && (
          <button
            className={status.paused ? "pause paused" : "pause"}
            onClick={() => {
              change(setPaused(!status.paused));
            }}
          >
            {status.paused ? "▶ Resume tracking" : "⏸ Pause tracking"}
          </button>
        )}
      </header>
      {error && (
        <p className="notice" role="alert">
          {error}
        </p>
      )}
      {status?.paused && <p className="notice">Tracking is paused. Nothing is being recorded.</p>}
      {blocks?.length === 0 && <p className="empty">Nothing was recorded on this day.</p>}
      {blocks && blocks.length > 0 && (
        <Chart
          blocks={blocks}
          day={day}
          view={view}
          selected={selected}
          onView={setChosenView}
          onSelect={setSelected}
        />
      )}
      {selected && (
        <Details
          mark={selected}
          excluded={status?.excludedApps ?? []}
          onExclude={(app) => {
            change(excludeApp(app));
          }}
          onClose={() => {
            setSelected(null);
          }}
        />
      )}
      {status && (
        <CountVideos
          counts={status.countVideos}
          onChange={(counts) => {
            change(setCountVideos(counts));
          }}
        />
      )}
      {status && (
        <ExcludedApps
          apps={status.excludedApps}
          onExclude={(app) => {
            change(excludeApp(app));
          }}
          onInclude={(app) => {
            change(includeApp(app));
          }}
        />
      )}
    </main>
  );
}
