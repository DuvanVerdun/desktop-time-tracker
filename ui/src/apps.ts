import type { Window } from "./api";

/** Returns what a window counts as: its website, or its app if there is none. */
export function placeOf(window: Pick<Window, "app" | "website">): string {
  return window.website || window.app;
}

/** Returns the name to show for what a window counts as. */
export function placeName(window: Pick<Window, "name" | "website">): string {
  return window.website || window.name;
}
