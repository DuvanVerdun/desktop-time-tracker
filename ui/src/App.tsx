import { useState } from "react";
import { getCategories, getStatus, setPaused, type Block, type SearchResult } from "./api";
import { placeOf } from "./model/apps";
import { readCalendar, saveCalendar } from "./model/calendar";
import { applyTheme, readTheme, type Theme } from "./model/theme";
import {
  dayRange,
  describePeriod,
  lengthOf,
  periodOfLength,
  periodRange,
  type Period,
  type Range,
} from "./model/time";
import { OverviewTab } from "./overview/OverviewTab";
import { PeriodPicker } from "./page/PeriodPicker";
import { Sidebar } from "./page/Sidebar";
import { SearchResults } from "./search/SearchResults";
import { PausedReminder } from "./settings/Pause";
import { Settings } from "./settings/Settings";
import { Problem } from "./shared/Problem";
import { useDebounced } from "./shared/useDebounced";
import { useHashPart } from "./shared/useHashPart";
import { describeProblem, useLive } from "./shared/useLive";
import { useToday } from "./shared/useToday";
import { TimelineTab, type Focus } from "./timeline/TimelineTab";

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
  const [focus, setFocus] = useState<Focus | null>(null);

  const [theme, setTheme] = useState(readTheme);
  const changeTheme = (next: Theme) => {
    applyTheme(next);
    setTheme(next);
  };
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
  const openBlock = ({ start, end }: Block) => {
    setFocus({ start, end });
    openTab("Timeline");
  };
  const openPart = (part: Range) => {
    showMoment(part.start >= today.start ? null : part.start);
    setPeriod(periodOfLength(lengthOf(part)));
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
    <div className="shell">
      <Sidebar
        tabs={TABS}
        tab={tab}
        onTab={(name) => {
          setWords("");
          openTab(name);
        }}
        words={words}
        onWords={setWords}
        theme={theme}
        onTheme={changeTheme}
      />
      <main>
        {status?.paused && (
          <PausedReminder
            onResume={() => {
              change(setPaused(false));
            }}
          />
        )}
        {notice && <Problem text={notice} />}
        {query ? (
          <>
            <h1>Search</h1>
            {!error && (
              <SearchResults words={query} today={today} calendar={calendar} onOpen={openResult} />
            )}
          </>
        ) : (
          <>
            <header className="top">
              <h1 className={tab === "Overview" ? "small" : undefined}>
                {showsTime ? describePeriod(range, shownPeriod) : tab}
              </h1>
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
                categories={categories ?? []}
                theme={theme}
                onTheme={changeTheme}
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
    </div>
  );
}
