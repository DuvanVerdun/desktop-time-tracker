import { useState } from "react";
import type { Category } from "./api";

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
  const [value, setValue] = useState("");
  return (
    <div className="category" role="group" aria-label={category.name}>
      <form
        className="line"
        onSubmit={(event) => {
          event.preventDefault();
          if (value.trim() === "") return;
          onAdd(value.trim());
          setValue("");
        }}
      >
        <input
          aria-label="App, site or word"
          placeholder="App, site or word"
          list={suggestions}
          value={value}
          onChange={(event) => {
            setValue(event.target.value);
          }}
        />
        <button type="submit">Add</button>
      </form>
      <ul className="chips">
        {category.rules.map((rule) => (
          <li key={rule.id}>
            {rule.kind === "title" ? `Titles with "${rule.value}"` : rule.value}
            <button
              aria-label={`Remove ${rule.value}`}
              onClick={() => {
                onRemove(rule.id);
              }}
            >
              ✕
            </button>
          </li>
        ))}
      </ul>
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
