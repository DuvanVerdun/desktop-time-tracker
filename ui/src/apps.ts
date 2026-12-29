import type { Window } from "./api";

const COLORS = 8;

/** Returns what a window counts as: its website, or its app if there is none. */
export function placeOf(window: Pick<Window, "app" | "website">): string {
  return window.website || window.app;
}

/** Returns the name to show for what a window counts as. */
export function placeName(window: Pick<Window, "name" | "website">): string {
  return window.website || window.name;
}

/** Picks the CSS color of an app or website. The same one always gets the same color. */
export function placeColor(place: string | null): string {
  if (place === null) return "var(--away)";
  let hash = 0;
  for (const letter of place.toLowerCase()) hash = (hash * 31 + (letter.codePointAt(0) ?? 0)) >>> 0;
  const mixed = (hash ^ (hash >>> 15)) >>> 0;
  return `var(--series-${String((mixed % COLORS) + 1)})`;
}
