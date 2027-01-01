import type { Block, Category, CategoryChoice } from "../api";
import { OTHER } from "../model/categories";

const AUTOMATIC = "automatic";
const MIXED = "mixed";

interface Props {
  blocks: Block[];
  categories: Category[];
  onChoose: (choices: CategoryChoice[]) => void;
}

/** A list to choose the category of some blocks by hand. */
export function EditCategory({ blocks, categories, onChoose }: Props) {
  const values = new Set(
    blocks.map((block) => (block.categoryChosen ? String(block.category) : AUTOMATIC)),
  );
  const [value = AUTOMATIC] = values;
  return (
    <label>
      Category
      <select
        value={values.size === 1 ? value : MIXED}
        onChange={(event) => {
          const chosen = event.target.value;
          const category = chosen === AUTOMATIC ? null : Number(chosen);
          const entries = [...new Set(blocks.map(({ entry }) => entry))];
          onChoose(entries.map((entry) => ({ entry, category })));
        }}
      >
        {values.size > 1 && (
          <option value={MIXED} disabled>
            Several
          </option>
        )}
        <option value={AUTOMATIC}>Automatic</option>
        {categories.map(({ id, name }) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
        <option value={OTHER}>Other</option>
      </select>
    </label>
  );
}
