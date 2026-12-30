/** The looks of the page. `system` follows Windows. */
export const THEMES = ["system", "light", "dark"] as const;

/** One look of the page. */
export type Theme = (typeof THEMES)[number];

const KEY = "theme";

/** Returns the theme the user chose. This design starts dark. */
export function readTheme(): Theme {
  const saved = localStorage.getItem(KEY);
  return THEMES.find((theme) => theme === saved) ?? "dark";
}

/** Shows a theme and remembers it in this browser. */
export function applyTheme(theme: Theme): void {
  localStorage.setItem(KEY, theme);
  document.documentElement.style.colorScheme = theme === "system" ? "light dark" : theme;
}
