import { useState } from "react";
import { getStatus, setPaused, type Status } from "./api";
import { PeriodPicker } from "./PeriodPicker";
import { Settings } from "./Settings";
import { dayRange, describePeriod, periodRange, type Period } from "./time";
import { TimelineTab } from "./TimelineTab";
import { TotalsTab } from "./TotalsTab";
import { describeProblem, useLive } from "./useLive";
import { TABS, useTab } from "./useTab";
import { useToday } from "./useToday";

/** The whole page. */
export function App() {
  const today = useToday();
  const [tab, openTab] = useTab();
  const [moment, setMoment] = useState<number | null>(null);
  const [period, setPeriod] = useState<Period>("day");
  const { data: status, error, reload } = useLive(getStatus);
  const [problem, setProblem] = useState<string | null>(null);

  const change = (action: Promise<Status>) => {
    action.then(
      () => {
        setProblem(null);
        reload();
      },
      (reason: unknown) => {
        setProblem(describeProblem(reason));
      },
    );
  };
  const shownPeriod = tab === "Timeline" ? "day" : period;
  const range = periodRange(moment ?? today.start, shownPeriod);
  const day = dayRange(moment ?? today.start);
  const notice = problem ?? error;

  return (
    <main>
      <nav className="top">
        <div className="tabs" role="tablist">
          {TABS.map((name) => (
            <button
              key={name}
              role="tab"
              aria-selected={tab === name}
              onClick={() => {
                openTab(name);
              }}
            >
              {name}
            </button>
          ))}
        </div>
        {status && (
          <button
            className={status.paused ? "paused" : ""}
            onClick={() => {
              change(setPaused(!status.paused));
            }}
          >
            {status.paused ? "▶ Resume tracking" : "⏸ Pause tracking"}
          </button>
        )}
      </nav>
      <header className="top">
        <h1>{tab === "Settings" ? tab : describePeriod(range, shownPeriod)}</h1>
        {tab !== "Settings" && (
          <PeriodPicker
            range={range}
            period={shownPeriod}
            today={today}
            onMove={setMoment}
            onPeriod={tab === "Timeline" ? null : setPeriod}
          />
        )}
      </header>
      {notice && (
        <p className="notice" role="alert">
          {notice}
        </p>
      )}
      {status?.paused && <p className="notice">Tracking is paused. Nothing is being recorded.</p>}
      {!error && tab === "Daily Totals" && <TotalsTab range={range} />}
      {!error && tab === "Timeline" && (
        <TimelineTab key={day.start} day={day} status={status} onChange={change} />
      )}
      {tab === "Settings" && status && <Settings status={status} onChange={change} />}
    </main>
  );
}
