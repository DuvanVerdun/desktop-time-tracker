import { useCallback, useState } from "react";
import { excludeApp, getTimeline, setTitleFilters, type Category, type Status } from "./api";
import { Chart } from "./Chart";
import { Details } from "./Details";
import type { Mark } from "./lanes";
import type { Range } from "./time";
import { useLive } from "./useLive";
import { fitTo } from "./view";

interface Props {
  day: Range;
  status: Status | null;
  categories: Category[];
  onChange: (action: Promise<unknown>) => void;
}

/** The tab that shows one day as a timeline. */
export function TimelineTab({ day, status, categories, onChange }: Props) {
  const { start, end } = day;
  const { data: blocks, error } = useLive(useCallback(() => getTimeline(start, end), [start, end]));
  const [chosenView, setChosenView] = useState<Range | null>(null);
  const [selected, setSelected] = useState<Mark | null>(null);

  if (error) {
    return (
      <p className="notice" role="alert">
        {error}
      </p>
    );
  }
  if (!blocks) return null;
  if (blocks.length === 0) return <p className="empty">Nothing was recorded on this day.</p>;
  return (
    <>
      <Chart
        blocks={blocks}
        day={day}
        view={chosenView ?? fitTo(blocks, day)}
        selected={selected}
        onView={setChosenView}
        onSelect={setSelected}
      />
      {selected && (
        <Details
          mark={selected}
          categories={categories}
          excluded={status?.excludedApps ?? []}
          filters={status?.titleFilters ?? []}
          onFilter={(website) => {
            onChange(setTitleFilters([...(status?.titleFilters ?? []), website]));
          }}
          onExclude={(app) => {
            onChange(excludeApp(app));
          }}
          onClose={() => {
            setSelected(null);
          }}
        />
      )}
    </>
  );
}
