const COLORS = 8;

/** Picks the CSS color of an app. The same app always gets the same one. */
export function appColor(app: string | null): string {
  if (app === null) return "var(--away)";
  let hash = 0;
  for (const letter of app.toLowerCase()) hash = (hash * 31 + (letter.codePointAt(0) ?? 0)) >>> 0;
  const mixed = (hash ^ (hash >>> 15)) >>> 0;
  return `var(--series-${String((mixed % COLORS) + 1)})`;
}
