import { AddOn } from "./AddOn";
import {
  excludeApp,
  includeApp,
  setCountVideos,
  setPaused,
  setTitleFilters,
  type Status,
} from "./api";
import { Backups } from "./Backups";
import { CountVideos } from "./CountVideos";
import { Export } from "./Export";
import { ImportActivityWatch } from "./ImportActivityWatch";
import { PauseTracking } from "./Pause";
import { ThemePicker } from "./ThemePicker";
import { WordList } from "./WordList";

interface Props {
  status: Status;
  onChange: (action: Promise<unknown>) => void;
}

/** The tab with everything the user can choose. */
export function Settings({ status, onChange }: Props) {
  return (
    <>
      <PauseTracking
        paused={status.paused}
        onChange={(paused) => {
          onChange(setPaused(paused));
        }}
      />
      <ThemePicker />
      <CountVideos
        counts={status.countVideos}
        onChange={(counts) => {
          onChange(setCountVideos(counts));
        }}
      />
      <AddOn connected={status.addOnConnected} folder={status.addOnFolder} />
      <WordList
        title="Title filters"
        explanation="A window is not saved if its title or address contains one of these words. What was saved before stays."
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
        explanation="These apps are never recorded. What was saved before stays."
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
      <Export />
      <Backups onChange={onChange} />
      <ImportActivityWatch />
    </>
  );
}
