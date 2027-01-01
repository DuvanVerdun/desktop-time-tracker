import {
  excludeApp,
  includeApp,
  setCountVideos,
  setPaused,
  setTitleFilters,
  type Category,
  type Status,
} from "../api";
import type { Calendar } from "../model/calendar";
import type { Theme } from "../model/theme";
import { useHashPart } from "../shared/useHashPart";
import { AddOn } from "./AddOn";
import { Backups } from "./Backups";
import { CalendarPicker } from "./CalendarPicker";
import { CategoryList } from "./CategoryList";
import { CountVideos } from "./CountVideos";
import { Export } from "./Export";
import { ImportActivityWatch } from "./ImportActivityWatch";
import { PauseTracking } from "./Pause";
import { ThemePicker } from "./ThemePicker";
import { WordList } from "./WordList";

const SECTIONS = ["General", "Categories", "Tracking", "Privacy", "Data"] as const;

interface Props {
  status: Status;
  categories: Category[];
  theme: Theme;
  onTheme: (theme: Theme) => void;
  calendar: Calendar;
  onCalendar: (calendar: Calendar) => void;
  onChange: (action: Promise<unknown>) => void;
}

/** The tab with everything the user can choose, in sections. */
export function Settings(props: Props) {
  const { status, categories, theme, onTheme, calendar, onCalendar, onChange } = props;
  const [section, openSection] = useHashPart(SECTIONS, 1);
  return (
    <div className="settings">
      <nav aria-label="Settings">
        {SECTIONS.map((name) => (
          <button
            key={name}
            aria-current={name === section ? "page" : undefined}
            onClick={() => {
              openSection(name);
            }}
          >
            {name}
          </button>
        ))}
      </nav>
      <div>
        {section === "General" && (
          <>
            <ThemePicker theme={theme} onTheme={onTheme} />
            <CalendarPicker calendar={calendar} onChange={onCalendar} />
            <PauseTracking
              paused={status.paused}
              onChange={(paused) => {
                onChange(setPaused(paused));
              }}
            />
          </>
        )}
        {section === "Categories" && <CategoryList categories={categories} onChange={onChange} />}
        {section === "Tracking" && (
          <>
            <CountVideos
              counts={status.countVideos}
              onChange={(counts) => {
                onChange(setCountVideos(counts));
              }}
            />
            <AddOn connected={status.addOnConnected} folder={status.addOnFolder} />
          </>
        )}
        {section === "Privacy" && (
          <>
            <WordList
              title="Title filters"
              explanation="A window is not saved if its title or address contains one of these words."
              words={status.titleFilters}
              label="Word to filter"
              placeholder="bank"
              onAdd={(word) => {
                onChange(setTitleFilters([...status.titleFilters, word]));
              }}
              onRemove={(word) => {
                onChange(setTitleFilters(status.titleFilters.filter((item) => item !== word)));
              }}
            />
            <WordList
              title="Excluded apps"
              explanation="These apps are never saved."
              words={status.excludedApps}
              label="Program to exclude"
              placeholder="program.exe"
              onAdd={(app) => {
                onChange(excludeApp(app));
              }}
              onRemove={(app) => {
                onChange(includeApp(app));
              }}
            />
          </>
        )}
        {section === "Data" && (
          <>
            <ImportActivityWatch />
            <Export />
            <Backups onChange={onChange} />
          </>
        )}
      </div>
    </div>
  );
}
