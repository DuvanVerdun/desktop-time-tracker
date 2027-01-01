import { THEMES, type Theme } from "../model/theme";

const LABELS: Record<Theme, string> = { system: "Same as Windows", light: "Light", dark: "Dark" };

interface Props {
  theme: Theme;
  onTheme: (theme: Theme) => void;
}

/** The choice between light and dark. */
export function ThemePicker({ theme, onTheme }: Props) {
  return (
    <fieldset className="card choices">
      <legend>Theme</legend>
      {THEMES.map((option) => (
        <label key={option}>
          <input
            type="radio"
            name="theme"
            checked={theme === option}
            onChange={() => {
              onTheme(option);
            }}
          />
          {LABELS[option]}
        </label>
      ))}
    </fieldset>
  );
}
