import type { Category, PlaceTotal, RuleKind, Window } from "./api";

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

/**
 * Finds the category of a window like the tracker does: by title, then website, then app. Without
 * a title, it is only the usual category of the app or website.
 */
export function findCategory(
  categories: Category[],
  { app, name, website, title = "" }: Omit<Window, "title" | "address"> & { title?: string },
): number {
  const matches = (test: (value: string) => boolean, ofKind: RuleKind) =>
    categories
      .flatMap(({ id, rules }) => rules.map(({ kind, value }) => ({ id, kind, value })))
      .filter(({ kind, value }) => kind === ofKind && test(value.toLowerCase()))
      .sort((a, b) => b.value.length - a.value.length);
  const [best] = [
    ...matches((value) => title.toLowerCase().includes(value), "title"),
    ...matches((value) => website === value || website.endsWith(`.${value}`), "website"),
    ...matches((value) => [app.toLowerCase(), name.toLowerCase()].includes(value), "app"),
  ];
  return best?.id ?? OTHER;
}

/** Returns the category that most of the time in some places belongs to. */
export function mostlyIn(categories: Category[], places: PlaceTotal[]): number {
  const totals = new Map<number, number>();
  for (const place of places) {
    const id = findCategory(categories, place);
    totals.set(id, (totals.get(id) ?? 0) + place.total);
  }
  const [most] = [...totals].sort(([, a], [, b]) => b - a);
  return most?.[0] ?? OTHER;
}
