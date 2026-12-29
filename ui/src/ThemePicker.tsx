import { useState } from "react";
import { applyTheme, readTheme, THEMES, type Theme } from "./theme";

const LABELS: Record<Theme, string> = { system: "Same as Windows", light: "Light", dark: "Dark" };

/** The choice between light and dark. */
export function ThemePicker() {
  const [theme, setTheme] = useState(readTheme);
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
              applyTheme(option);
              setTheme(option);
            }}
          />
          {LABELS[option]}
        </label>
      ))}
    </fieldset>
  );
}
