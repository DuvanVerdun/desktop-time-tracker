import { chooseCategories, deleteTime, setAwayLabel, type Category } from "../api";
import type { Mark } from "../model/lanes";
import type { Range } from "../model/time";
import { DeleteTime } from "./DeleteTime";
import { EditCategory } from "./EditCategory";
import { EditLabel } from "./EditLabel";

/** A change that can be taken back. */
export interface Undo {
  message: string;
  run: () => Promise<unknown>;
}

interface Props {
  day: Range;
  mark: Mark;
  /** Active time has a category. Time away has a label. */
  isActive: boolean;
  categories: Category[];
  /** Receives each change, with the way to undo it, or null if it is final. */
  onEdit: (change: Promise<Undo | null>) => void;
}

/** The ways to change a part of the day. */
export function EditBlocks({ day, mark, isActive, categories, onEdit }: Props) {
  const label = mark.blocks[0]?.label ?? "";
  return (
    <>
      {isActive ? (
        <EditCategory
          blocks={mark.blocks}
          categories={categories}
          onChoose={(choices) => {
            onEdit(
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
            onEdit(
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
          onEdit(deleteTime(range).then(() => null));
        }}
      />
    </>
  );
}
