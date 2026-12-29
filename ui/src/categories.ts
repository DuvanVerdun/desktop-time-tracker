import type { Category } from "./api";

const COLORS = 8;

/** The category of everything that matches no rule. */
export const OTHER = 0;

/** Returns the name of a category. */
export function categoryName(categories: Category[], id: number): string {
  return categories.find((category) => category.id === id)?.name ?? "Other";
}

/** Picks the CSS color of a category. The same one always gets the same color. */
export function categoryColor(id: number): string {
  return id === OTHER ? "var(--away)" : `var(--series-${String(((id - 1) % COLORS) + 1)})`;
}
