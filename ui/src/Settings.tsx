import { excludeApp, includeApp, setCountVideos, type Status } from "./api";
import { CountVideos } from "./CountVideos";
import { ExcludedApps } from "./ExcludedApps";
import { ImportActivityWatch } from "./ImportActivityWatch";
import { ThemePicker } from "./ThemePicker";

interface Props {
  status: Status;
  onChange: (action: Promise<Status>) => void;
}

/** The tab with everything the user can choose. */
export function Settings({ status, onChange }: Props) {
  return (
    <>
      <ThemePicker />
      <CountVideos
        counts={status.countVideos}
        onChange={(counts) => {
          onChange(setCountVideos(counts));
        }}
      />
      <ExcludedApps
        apps={status.excludedApps}
        onExclude={(app) => {
          onChange(excludeApp(app));
        }}
        onInclude={(app) => {
          onChange(includeApp(app));
        }}
      />
      <ImportActivityWatch />
    </>
  );
}
