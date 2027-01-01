import { useState } from "react";
import { importActivityWatch } from "../api";
import { describeProblem } from "../shared/useLive";

function describeResult(imported: number): string {
  return imported === 0
    ? "There was nothing new to import."
    : `Done. ${imported.toLocaleString("en-US")} entries were added.`;
}

/** A button that copies the last month from ActivityWatch. */
export function ImportActivityWatch() {
  const [isBusy, setIsBusy] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  const run = async () => {
    setIsBusy(true);
    setResult(null);
    try {
      setResult(describeResult(await importActivityWatch()));
    } catch (problem) {
      setResult(describeProblem(problem));
    }
    setIsBusy(false);
  };

  return (
    <section className="card">
      <h2>Import from ActivityWatch</h2>
      <p>
        Adds the last 30 days of apps, titles and time away, up to when this app started recording.
        ActivityWatch must be open. Everything stays on this PC.
      </p>
      <div className="line">
        <button disabled={isBusy} onClick={() => void run()}>
          {isBusy ? "Importing…" : "Import"}
        </button>
        <span role="status">{result}</span>
      </div>
    </section>
  );
}
