import { useState } from "react";
import { getCategories, getStatus, setPaused, type Block, type SearchResult } from "./api";
import { placeOf } from "./apps";
import type { Selection } from "./lanes";
import { PausedReminder } from "./Pause";
import { PeriodPicker } from "./PeriodPicker";
import { readCalendar, saveCalendar } from "./calendar";
import { SearchResults } from "./SearchResults";
import { Settings } from "./Settings";
import { dayRange, describePeriod, periodRange, type Period, type Range } from "./time";
import { TimelineTab } from "./TimelineTab";
import { OverviewTab } from "./OverviewTab";
import { useDebounced } from "./useDebounced";
import { describeProblem, useLive } from "./useLive";
import { useHashPart } from "./useHashPart";
import { useToday } from "./useToday";

const TABS = ["Overview", "Timeline", "Settings"] as const;

/** The whole page. */
export function App() {
  const [calendar, setCalendar] = useState(readCalendar);
  const today = useToday(calendar);
  const [tab, openTab] = useHashPart(TABS, 0);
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
  const openBlock = ({ window, start, end }: Block) => {
    setFocus({ place: window && placeOf(window), start, end });
    openTab("Timeline");
  };
  const openPart = ({ start }: Range) => {
    showMoment(start >= today.start ? null : start);
    setPeriod(period === "year" ? "month" : "day");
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
  const range = periodRange(moment ?? today.start, shownPeriod, 0, calendar);
  const day = dayRange(moment ?? today.start, 0, calendar);
  const showsTime = tab === "Overview" || tab === "Timeline";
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
        {status?.paused && (
          <PausedReminder
            onResume={() => {
              change(setPaused(false));
            }}
          />
        )}
      </nav>
      {notice && (
        <p className="notice" role="alert">
          {notice}
        </p>
      )}
      {query ? (
        <>
          <h1>Search</h1>
          {!error && (
            <SearchResults
              words={query}
              today={today}
              calendar={calendar}
              categories={categories ?? []}
              onOpen={openResult}
            />
          )}
        </>
      ) : (
        <>
          <header className="top">
            <h1>{showsTime ? describePeriod(range, shownPeriod) : tab}</h1>
            {showsTime && (
              <PeriodPicker
                range={range}
                period={shownPeriod}
                today={today}
                calendar={calendar}
                onMove={showMoment}
                onPeriod={tab === "Timeline" ? null : setPeriod}
              />
            )}
          </header>
          {!error && tab === "Overview" && (
            <OverviewTab
              calendar={calendar}
              range={range}
              period={period}
              categories={categories ?? []}
              onPart={openPart}
              onBlock={openBlock}
            />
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
          {tab === "Settings" && status && (
            <Settings
              status={status}
              calendar={calendar}
              onCalendar={(next) => {
                saveCalendar(next);
                setCalendar(next);
                showMoment(null);
              }}
              onChange={change}
            />
          )}
        </>
      )}
    </main>
  );
}
