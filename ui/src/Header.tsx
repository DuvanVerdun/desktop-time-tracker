import { Logo } from "./Logo";
import type { Theme } from "./theme";
import { ThemeButton } from "./ThemeButton";

interface Props<Tab extends string> {
  tabs: readonly Tab[];
  tab: Tab;
  onTab: (tab: Tab) => void;
  words: string;
  onWords: (words: string) => void;
  theme: Theme;
  onTheme: (theme: Theme) => void;
}

/** The floating bar with the logo, the tabs and the search. */
export function Header<Tab extends string>(props: Props<Tab>) {
  const { tabs, tab, onTab, words, onWords, theme, onTheme } = props;
  return (
    <nav className="topbar">
      <Logo />
      <div className="tabs" role="tablist">
        {tabs.map((name) => (
          <button
            key={name}
            role="tab"
            aria-selected={tab === name}
            onClick={() => {
              onTab(name);
            }}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="tools">
        <input
          type="search"
          aria-label="Search"
          placeholder="Search"
          value={words}
          onChange={(event) => {
            onWords(event.target.value);
          }}
        />
        <ThemeButton theme={theme} onTheme={onTheme} />
      </div>
    </nav>
  );
}
