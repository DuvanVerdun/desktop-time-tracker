import { useCallback, useId, useState } from "react";
import {
  addCategory,
  addRule,
  deleteCategory,
  deleteRule,
  getTotals,
  renameCategory,
  type Category,
} from "../api";
import { placeName } from "../model/apps";
import { DAY } from "../model/time";
import { AddField } from "../shared/AddField";
import { Swatch } from "../shared/Swatch";
import { useLive } from "../shared/useLive";
import { CategoryDetails } from "./CategoryDetails";

const SUGGESTED_FROM = 30 * DAY;

interface Props {
  categories: Category[];
  onChange: (action: Promise<unknown>) => void;
}

/** The list of categories. Clicking one shows what belongs to it. */
export function CategoryList({ categories, onChange }: Props) {
  const { data: recent } = useLive(
    useCallback(() => getTotals(Date.now() - SUGGESTED_FROM, Date.now()), []),
  );
  const [opened, setOpened] = useState<number | null>(null);
  const suggestions = useId();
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
              <Swatch category={category.id} />
              {category.name}
            </button>
            {opened === category.id && (
              <CategoryDetails
                key={category.name}
                category={category}
                suggestions={suggestions}
                onRename={(newName) => {
                  onChange(renameCategory(category.id, newName));
                }}
                onDelete={() => {
                  onChange(deleteCategory(category.id));
                }}
                onAdd={(value) => {
                  onChange(addRule(category.id, value));
                }}
                onRemove={(rule) => {
                  onChange(deleteRule(rule));
                }}
              />
            )}
          </li>
        ))}
      </ul>
      <AddField
        label="New category"
        onAdd={(name) => {
          onChange(addCategory(name));
        }}
      />
    </section>
  );
}
