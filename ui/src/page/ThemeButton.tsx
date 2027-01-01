import { isDark, type Theme } from "../model/theme";

const SUN =
  "M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4l1.4-1.4M17 7l1.4-1.4M16 12a4 4 0 1 1-8 0a4 4 0 0 1 8 0";
const MOON = "M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z";

interface Props {
  theme: Theme;
  onTheme: (theme: Theme) => void;
}

/** Switches between light and dark. */
export function ThemeButton({ theme, onTheme }: Props) {
  const next = isDark(theme) ? "light" : "dark";
  return (
    <button
      className="theme"
      aria-label={`Use the ${next} theme`}
      title={`Use the ${next} theme`}
      onClick={() => {
        onTheme(next);
      }}
    >
      <svg
        viewBox="0 0 24 24"
        width="18"
        height="18"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d={next === "light" ? SUN : MOON} />
      </svg>
    </button>
  );
}
