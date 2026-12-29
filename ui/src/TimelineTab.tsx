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
import { Chart } from "./Chart";
import { DeleteTime } from "./DeleteTime";
import { Details } from "./Details";
import { EditCategory } from "./EditCategory";
import { EditLabel } from "./EditLabel";
import { findMark, type Selection } from "./lanes";
import type { Range } from "./time";
import { useLive } from "./useLive";
import { fitTo, viewAround } from "./view";

interface Props {
  day: Range;
  status: Status | null;
  categories: Category[];
  /** What to show at first, if something was chosen elsewhere. */
  focus: Selection | null;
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
  const [chosenView, setChosenView] = useState(() => focus && viewAround(focus, day));
  const [selected, setSelected] = useState(focus);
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

  const mark = selected && findMark(blocks, selected);
  const edit = (action: Promise<Undo | null>) => {
    onChange(
      action.then((next) => {
        setUndo(next);
        reload();
      }),
    );
  };
  const label = mark?.blocks[0]?.label ?? "";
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
      {mark && (
        <Details
          mark={mark}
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
        >
          {mark.blocks[0]?.window ? (
            <EditCategory
              blocks={mark.blocks}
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
              key={`${String(mark.start)} ${label}`}
              label={label}
              onSave={(text) => {
                edit(
                  setAwayLabel(mark, text).then(() => ({
                    message: "The label was changed.",
                    run: () => setAwayLabel(mark, label),
                  })),
                );
              }}
            />
          )}
          <DeleteTime
            key={mark.start}
            day={day}
            range={mark}
            onDelete={(range) => {
              edit(deleteTime(range).then(() => null));
              setSelected(null);
            }}
          />
        </Details>
      )}
    </>
  );
}
