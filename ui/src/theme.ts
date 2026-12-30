/** The looks of the page. `system` follows Windows. */
export const THEMES = ["system", "light", "dark"] as const;

/** One look of the page. */
export type Theme = (typeof THEMES)[number];

const KEY = "theme";

/** Returns the theme the user chose. At first it follows Windows. */
export function readTheme(): Theme {
  const saved = localStorage.getItem(KEY);
  return THEMES.find((theme) => theme === saved) ?? "system";
}

/** Tells if a theme looks dark right now. */
export function isDark(theme: Theme): boolean {
  if (theme !== "system") return theme === "dark";
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

/** Shows a theme and remembers it in this browser. */
export function applyTheme(theme: Theme): void {
  localStorage.setItem(KEY, theme);
  document.documentElement.style.colorScheme = theme === "system" ? "light dark" : theme;
}
