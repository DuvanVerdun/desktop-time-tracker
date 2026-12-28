const COLORS = 8;

/** Turns a program name like `chrome.exe` into a readable one like `Chrome`. */
export function appName(app: string | null): string {
  if (app === null) return "Away";
  const name = app.replace(/\.exe$/i, "");
  return name.charAt(0).toUpperCase() + name.slice(1);
}

/** Picks the CSS color of an app. The same app always gets the same one. */
export function appColor(app: string | null): string {
  if (app === null) return "var(--away)";
  let hash = 0;
  for (const letter of app.toLowerCase()) hash = (hash * 31 + (letter.codePointAt(0) ?? 0)) >>> 0;
  const mixed = (hash ^ (hash >>> 15)) >>> 0;
  return `var(--series-${String((mixed % COLORS) + 1)})`;
}
