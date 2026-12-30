import type { PlaceTotal, Window } from "./api";

/** Returns what a window counts as: its website, or its app if there is none. */
export function placeOf(window: Pick<Window, "app" | "website">): string {
  return window.website || window.app;
}

/** Returns the name to show for what a window counts as. */
export function placeName(window: Pick<Window, "name" | "website">): string {
  return window.website || window.name;
}

/** An app with everything done in it, and the website or app that took most of it. */
export interface AppTotal {
  app: string;
  name: string;
  total: number;
  main: PlaceTotal;
}

/** Adds up the time of each app, so a browser counts with all its websites. */
export function totalsOfApps(places: PlaceTotal[]): AppTotal[] {
  const apps = new Map<string, AppTotal>();
  for (const place of places.toSorted((a, b) => b.total - a.total)) {
    const { app, name, total } = place;
    const known = apps.get(app);
    apps.set(
      app,
      known ? { ...known, total: known.total + total } : { app, name, total, main: place },
    );
  }
  return [...apps.values()].sort((a, b) => b.total - a.total);
}
