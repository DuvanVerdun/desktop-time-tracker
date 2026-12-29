import { useState } from "react";
import type { Category, RuleKind } from "./api";
import { categoryColor } from "./categories";

const KINDS: Record<RuleKind, { label: string; example: string }> = {
  app: { label: "App", example: "Spotify" },
  website: { label: "Website", example: "youtube.com" },
  title: { label: "Title contains", example: "tutorial" },
};

interface Props {
  category: Category;
  onRename: (name: string) => void;
  onDelete: () => void;
  onAddRule: (kind: RuleKind, value: string) => void;
  onDeleteRule: (id: number) => void;
}

/** One category with its rules, and ways to change them. */
export function CategoryCard({ category, onRename, onDelete, onAddRule, onDeleteRule }: Props) {
  const [kind, setKind] = useState<RuleKind>("app");
  const [value, setValue] = useState("");
  return (
    <section className="card" aria-label={category.name}>
      <div className="line">
        <span className="swatch" style={{ background: categoryColor(category.id) }} />
        <input
          className="title"
          aria-label="Category name"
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
        <button
          onClick={() => {
            if (window.confirm(`Delete "${category.name}" and its rules?`)) onDelete();
          }}
        >
          Delete
        </button>
      </div>
      <ul className="chips">
        {category.rules.map((rule) => (
          <li key={rule.id}>
            <span className="when">{KINDS[rule.kind].label}</span> {rule.value}
            <button
              aria-label={`Remove ${rule.value}`}
              onClick={() => {
                onDeleteRule(rule.id);
              }}
            >
              ✕
            </button>
          </li>
        ))}
      </ul>
      <form
        className="line"
        onSubmit={(event) => {
          event.preventDefault();
          if (value.trim() === "") return;
          onAddRule(kind, value);
          setValue("");
        }}
      >
        <select
          aria-label="Kind of rule"
          value={kind}
          onChange={(event) => {
            setKind(event.target.value as RuleKind);
          }}
        >
          {Object.entries(KINDS).map(([key, { label }]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
        <input
          aria-label={`Rule for ${category.name}`}
          placeholder={KINDS[kind].example}
          value={value}
          onChange={(event) => {
            setValue(event.target.value);
          }}
        />
        <button type="submit">Add rule</button>
      </form>
    </section>
  );
}
