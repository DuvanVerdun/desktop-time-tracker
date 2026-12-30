interface Props {
  paused: boolean;
  onChange: (paused: boolean) => void;
}

/** The setting that pauses and resumes tracking. */
export function PauseTracking({ paused, onChange }: Props) {
  return (
    <section className="card">
      <h2>Tracking</h2>
      <p>
        {paused
          ? "Tracking is paused. Nothing is being recorded."
          : "Your activity is being recorded. While paused, nothing is. Pausing ends when the app restarts."}
      </p>
      <div className="line">
        <button
          onClick={() => {
            onChange(!paused);
          }}
        >
          {paused ? "▶ Resume tracking" : "⏸ Pause tracking"}
        </button>
      </div>
    </section>
  );
}

/** A reminder that tracking is paused, with a quick way to resume. */
export function PausedReminder({ onResume }: { onResume: () => void }) {
  return (
    <div className="paused" role="status">
      <span aria-hidden="true">⏸</span>
      Paused
      <button onClick={onResume}>Resume</button>
    </div>
  );
}
