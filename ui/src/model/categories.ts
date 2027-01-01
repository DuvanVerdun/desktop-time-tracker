import type { Category, PlaceTotal } from "../api";
import { biggest, sumBy } from "./sums";

const COLORS = 8;

/** The category of everything that matches no rule. */
export const OTHER = 0;

/** Returns the name of a category. */
export function categoryName(categories: Category[], id: number): string {
  return categories.find((category) => category.id === id)?.name ?? "Other";
}

/** Picks the CSS color of a category. The same one always gets the same color. Null is time away. */
export function categoryColor(id: number | null): string {
  if (id === null) return "var(--away)";
  return id === OTHER ? "var(--other)" : `var(--series-${String(((id - 1) % COLORS) + 1)})`;
}

/** Tells if a category steps back because the user points at another one. */
export function isFaded(category: number | null, spotlight: number | null): boolean {
  return spotlight !== null && spotlight !== category;
}

/** Returns the category that most of the time in some places belongs to. */
export function mostlyIn(places: PlaceTotal[]): number {
  const totals = sumBy(
    places,
    ({ category }) => category,
    ({ total }) => total,
  );
  return biggest(totals) ?? OTHER;
}
