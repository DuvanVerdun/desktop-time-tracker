import type { Category } from "../api";
import { AddField } from "../shared/AddField";
import { Chips } from "../shared/Chips";

interface Props {
  category: Category;
  /** The id of a list of apps and sites to suggest. */
  suggestions: string;
  onRename: (name: string) => void;
  onDelete: () => void;
  onAdd: (value: string) => void;
  onRemove: (rule: number) => void;
}

/** What belongs to one category, and ways to change it. */
export function CategoryDetails({
  category,
  suggestions,
  onRename,
  onDelete,
  onAdd,
  onRemove,
}: Props) {
  return (
    <div className="category" role="group" aria-label={category.name}>
      <AddField label="App, site or word" suggestions={suggestions} onAdd={onAdd} />
      <Chips
        chips={category.rules.map(({ id, kind, value }) => ({
          key: id,
          name: value,
          text: kind === "title" ? `Titles with "${value}"` : value,
          onRemove: () => {
            onRemove(id);
          },
        }))}
      />
      <div className="line">
        <label>
          Name
          <input
            defaultValue={category.name}
            onKeyDown={(event) => {
              if (event.key === "Enter") event.currentTarget.blur();
            }}
            onBlur={(event) => {
              const name = event.target.value.trim();
              if (name === "") event.target.value = category.name;
              else if (name !== category.name) onRename(name);
            }}
          />
        </label>
        <button
          onClick={() => {
            if (window.confirm(`Delete "${category.name}"? Its time will count as "Other".`)) {
              onDelete();
            }
          }}
        >
          Delete category
        </button>
      </div>
    </div>
  );
}
