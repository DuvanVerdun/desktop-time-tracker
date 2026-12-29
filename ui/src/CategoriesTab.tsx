import { useState } from "react";
import {
  addCategory,
  addRule,
  deleteCategory,
  deleteRule,
  renameCategory,
  type Category,
} from "./api";
import { CategoryCard } from "./CategoryCard";

interface Props {
  categories: Category[];
  onChange: (action: Promise<unknown>) => void;
}

/** The tab where the user decides what belongs to each category. */
export function CategoriesTab({ categories, onChange }: Props) {
  const [name, setName] = useState("");
  return (
    <>
      <p className="when">
        Changes also apply to past days. If several rules match, titles beat websites, and websites
        beat apps. Everything else is &quot;Other&quot;.
      </p>
      {categories.map((category) => (
        <CategoryCard
          key={`${String(category.id)} ${category.name}`}
          category={category}
          onRename={(newName) => {
            onChange(renameCategory(category.id, newName));
          }}
          onDelete={() => {
            onChange(deleteCategory(category.id));
          }}
          onAddRule={(kind, value) => {
            onChange(addRule(category.id, kind, value));
          }}
          onDeleteRule={(id) => {
            onChange(deleteRule(id));
          }}
        />
      ))}
      <form
        className="card line"
        onSubmit={(event) => {
          event.preventDefault();
          if (name.trim() === "") return;
          onChange(addCategory(name));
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
        <button type="submit">Add category</button>
      </form>
    </>
  );
}
