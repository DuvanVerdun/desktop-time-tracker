import { useCallback, useId, useState } from "react";
import {
  addCategory,
  addRule,
  deleteCategory,
  deleteRule,
  getCategories,
  getTotals,
  renameCategory,
} from "./api";
import { placeName } from "./apps";
import { categoryColor } from "./categories";
import { CategoryDetails } from "./CategoryDetails";
import { HOUR } from "./time";
import { useLive } from "./useLive";

const SUGGESTED_FROM = 30 * 24 * HOUR;

interface Props {
  onChange: (action: Promise<unknown>) => void;
}

/** The list of categories. Clicking one shows what belongs to it. */
export function CategoryList({ onChange }: Props) {
  const { data: categories, reload } = useLive(getCategories);
  const { data: recent } = useLive(
    useCallback(() => getTotals(Date.now() - SUGGESTED_FROM, Date.now()), []),
  );
  const [opened, setOpened] = useState<number | null>(null);
  const [name, setName] = useState("");
  const suggestions = useId();
  const change = (action: Promise<unknown>) => {
    onChange(action.then(reload));
  };
  if (!categories) return null;
  return (
    <section className="card" aria-label="Categories">
      <p>Click a category to see its apps and sites. Changes also apply to past days.</p>
      <datalist id={suggestions}>
        {[...new Set(recent?.places.map(placeName))].map((place) => (
          <option key={place} value={place} />
        ))}
      </datalist>
      <ul className="categories">
        {categories.map((category) => (
          <li key={category.id}>
            <button
              className="row"
              aria-expanded={opened === category.id}
              onClick={() => {
                setOpened(opened === category.id ? null : category.id);
              }}
            >
              <span className="swatch" style={{ background: categoryColor(category.id) }} />
              {category.name}
            </button>
            {opened === category.id && (
              <CategoryDetails
                key={category.name}
                category={category}
                suggestions={suggestions}
                onRename={(newName) => {
                  change(renameCategory(category.id, newName));
                }}
                onDelete={() => {
                  change(deleteCategory(category.id));
                }}
                onAdd={(value) => {
                  change(addRule(category.id, value));
                }}
                onRemove={(rule) => {
                  change(deleteRule(rule));
                }}
              />
            )}
          </li>
        ))}
      </ul>
      <form
        className="line"
        onSubmit={(event) => {
          event.preventDefault();
          if (name.trim() === "") return;
          change(addCategory(name));
          setName("");
        }}
      >
        <input
          aria-label="New category"
          placeholder="New category"
          value={name}
          onChange={(event) => {
            setName(event.target.value);
          }}
        />
        <button type="submit">Add</button>
      </form>
    </section>
  );
}
