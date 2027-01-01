import type { PlaceTotal, Window } from "../api";

/** Returns what a window counts as: its website, or its app if there is none. */
export function placeOf(window: Pick<Window, "app" | "website">): string {
  return window.website || window.app;
}

/** Returns the name to show for what a window counts as. */
export function placeName(window: Pick<Window, "name" | "website">): string {
  return window.website || window.name;
}

/** An app with the time of everything done in it. */
export interface AppTotal {
  app: string;
  name: string;
  total: number;
  places: PlaceTotal[];
}

/** Adds up the time of each app, so a browser counts with all its websites. */
export function totalsOfApps(places: PlaceTotal[]): AppTotal[] {
  const apps = new Map<string, AppTotal>();
  for (const place of places) {
    const { app, name, total } = place;
    const known = apps.get(app) ?? { app, name, total: 0, places: [] };
    apps.set(app, { ...known, total: known.total + total, places: [...known.places, place] });
  }
  return [...apps.values()].sort((a, b) => b.total - a.total);
}
