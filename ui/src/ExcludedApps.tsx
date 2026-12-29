import { useState } from "react";

interface Props {
  apps: string[];
  onExclude: (app: string) => void;
  onInclude: (app: string) => void;
}

/** The list of apps that are never recorded, and a way to change it. */
export function ExcludedApps({ apps, onExclude, onInclude }: Props) {
  const [name, setName] = useState("");
  return (
    <details className="card excluded">
      <summary>Excluded apps ({apps.length})</summary>
      <p>These apps are never recorded. What was saved before stays in the timeline.</p>
      <ul>
        {apps.map((app) => (
          <li key={app}>
            {app}
            <button
              aria-label={`Track ${app} again`}
              onClick={() => {
                onInclude(app);
              }}
            >
              Track again
            </button>
          </li>
        ))}
      </ul>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (name.trim() === "") return;
          onExclude(name.trim());
          setName("");
        }}
      >
        <input
          aria-label="Program to exclude"
          placeholder="program.exe"
          value={name}
          onChange={(event) => {
            setName(event.target.value);
          }}
        />
        <button type="submit">Exclude</button>
      </form>
    </details>
  );
}
