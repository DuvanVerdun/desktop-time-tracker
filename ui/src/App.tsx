import { useState } from "react";
import { getCategories, getStatus, setPaused, type SearchResult } from "./api";
import { placeOf } from "./apps";
import { CategoriesTab } from "./CategoriesTab";
import type { Selection } from "./lanes";
import { PeriodPicker } from "./PeriodPicker";
import { SearchResults } from "./SearchResults";
import { Settings } from "./Settings";
import { dayRange, describePeriod, periodRange, type Period } from "./time";
import { TimelineTab } from "./TimelineTab";
import { TotalsTab } from "./TotalsTab";
import { useDebounced } from "./useDebounced";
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
  const { data: categories, reload: reloadCategories } = useLive(getCategories);
  const [problem, setProblem] = useState<string | null>(null);

  const [words, setWords] = useState("");
  const query = useDebounced(words.trim());
  const [focus, setFocus] = useState<Selection | null>(null);

  const showMoment = (next: number | null) => {
    setMoment(next);
    setFocus(null);
  };
  const openResult = ({ window, start, end }: SearchResult) => {
    setMoment(start >= today.start ? null : start);
    setFocus({ place: window && placeOf(window), start, end });
    setWords("");
    openTab("Timeline");
  };
  const change = (action: Promise<unknown>) => {
    action.then(
      () => {
        setProblem(null);
        reload();
        reloadCategories();
      },
      (reason: unknown) => {
        setProblem(describeProblem(reason));
      },
    );
  };
  const shownPeriod = tab === "Timeline" ? "day" : period;
  const range = periodRange(moment ?? today.start, shownPeriod);
  const day = dayRange(moment ?? today.start);
  const showsTime = tab === "Daily Totals" || tab === "Timeline";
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
                setWords("");
                openTab(name);
              }}
            >
              {name}
            </button>
          ))}
        </div>
        <input
          type="search"
          aria-label="Search"
          placeholder="Search"
          value={words}
          onChange={(event) => {
            setWords(event.target.value);
          }}
        />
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
      {notice && (
        <p className="notice" role="alert">
          {notice}
        </p>
      )}
      {status?.paused && <p className="notice">Tracking is paused. Nothing is being recorded.</p>}
      {query ? (
        <>
          <h1>Search</h1>
          {!error && <SearchResults words={query} onOpen={openResult} />}
        </>
      ) : (
        <>
          {" "}
          <header className="top">
            <h1>{showsTime ? describePeriod(range, shownPeriod) : tab}</h1>
            {showsTime && (
              <PeriodPicker
                range={range}
                period={shownPeriod}
                today={today}
                onMove={showMoment}
                onPeriod={tab === "Timeline" ? null : setPeriod}
              />
            )}
          </header>
          {!error && tab === "Daily Totals" && (
            <TotalsTab range={range} categories={categories ?? []} />
          )}
          {!error && tab === "Timeline" && (
            <TimelineTab
              key={`${String(day.start)} ${String(focus?.start)}`}
              day={day}
              status={status}
              categories={categories ?? []}
              focus={focus}
              onChange={change}
            />
          )}
          {tab === "Categories" && categories && (
            <CategoriesTab categories={categories} onChange={change} />
          )}
          {tab === "Settings" && status && <Settings status={status} onChange={change} />}
        </>
      )}{" "}
    </main>
  );
}
