import type { Theme } from "../model/theme";
import { Logo } from "./Logo";
import { ThemeButton } from "./ThemeButton";

const ICONS: Record<string, string> = {
  Overview: "M4 10v4M8 6v12M12 9v6M16 4v16M20 10v4",
  Timeline: "M4 5v14M8 5h12v5H8zM8 14h8v5H8z",
  Settings:
    "M4 8h8M18 8h2M4 16h2M12 16h8M18 8a3 3 0 1 1-6 0a3 3 0 0 1 6 0M12 16a3 3 0 1 1-6 0a3 3 0 0 1 6 0",
};

interface Props<Tab extends string> {
  tabs: readonly Tab[];
  tab: Tab;
  onTab: (tab: Tab) => void;
  words: string;
  onWords: (words: string) => void;
  theme: Theme;
  onTheme: (theme: Theme) => void;
}

/** The column with the logo, the search and the tabs. On small screens it is a bar on top. */
export function Sidebar<Tab extends string>(props: Props<Tab>) {
  const { tabs, tab, onTab, words, onWords, theme, onTheme } = props;
  return (
    <nav className="sidebar">
      <div className="brand">
        <Logo />
        <ThemeButton theme={theme} onTheme={onTheme} />
      </div>
      <input
        type="search"
        aria-label="Search"
        placeholder="Search"
        value={words}
        onChange={(event) => {
          onWords(event.target.value);
        }}
      />
      <div className="places" role="tablist">
        {tabs.map((name) => (
          <button
            key={name}
            role="tab"
            aria-selected={tab === name}
            onClick={() => {
              onTab(name);
            }}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinejoin="round"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d={ICONS[name]} />
            </svg>
            {name}
          </button>
        ))}
      </div>
    </nav>
  );
}
