import { useState } from "react";
import { getBackups, restoreBackup } from "../api";
import { dayRange, describePeriod } from "../model/time";
import { Problem } from "../shared/Problem";
import { useLive } from "../shared/useLive";

const BEFORE_RESTORE = "before-restore";

function describeBackup(name: string): string {
  if (name === BEFORE_RESTORE) return "Before the last restore";
  return describePeriod(dayRange(new Date(`${name}T12:00`).getTime()), "day");
}

interface Props {
  onChange: (action: Promise<unknown>) => void;
}

/** The daily backups, and a way to go back to one of them. */
export function Backups({ onChange }: Props) {
  const { data, error, reload } = useLive(getBackups);
  const [chosen, setChosen] = useState<string | null>(null);
  const names = data?.names ?? [];
  const name = chosen !== null && names.includes(chosen) ? chosen : names[0];
  return (
    <section className="card">
      <h2>Backups</h2>
      <p>
        A copy is saved on this PC every day, and the last 7 are kept. Restoring one replaces
        everything, including settings and categories.
      </p>
      {error && <Problem text={error} />}
      {data?.problem && <Problem text={`The last backup failed: ${data.problem}`} />}
      {data && names.length === 0 && <p>There are no backups yet.</p>}
      {name !== undefined && (
        <form
          className="line"
          onSubmit={(event) => {
            event.preventDefault();
            const question = `Replace everything with this backup: ${describeBackup(name)}? What was recorded after it is removed. A copy of what you have now is saved first.`;
            if (window.confirm(question)) onChange(restoreBackup(name).then(reload));
          }}
        >
          <select
            aria-label="Backup"
            value={name}
            onChange={(event) => {
              setChosen(event.target.value);
            }}
          >
            {names.map((option) => (
              <option key={option} value={option}>
                {describeBackup(option)}
              </option>
            ))}
          </select>
          <button type="submit">Restore</button>
        </form>
      )}
    </section>
  );
}
