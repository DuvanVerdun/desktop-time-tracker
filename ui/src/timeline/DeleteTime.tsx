import { useState } from "react";
import { formatTime, readTime, type Range } from "../model/time";

interface Props {
  day: Range;
  /** The times to start with. */
  range: Range;
  onDelete: (range: Range) => void;
}

/** Fields to choose a time range and delete everything in it. */
export function DeleteTime({ day, range, onDelete }: Props) {
  const [from, setFrom] = useState(formatTime(range.start, true));
  const [to, setTo] = useState(formatTime(range.end, true));
  const start = readTime(day, from);
  const end = readTime(day, to, true);
  const field = (label: string, value: string, change: (value: string) => void) => (
    <label>
      {label}
      <input
        type="time"
        step={1}
        value={value}
        onChange={(event) => {
          change(event.target.value);
        }}
      />
    </label>
  );
  return (
    <details>
      <summary>Delete time</summary>
      <form
        className="line"
        onSubmit={(event) => {
          event.preventDefault();
          if (start === null || end === null) return;
          const question = `Delete everything recorded from ${from} to ${to}, in all apps and backups? This can't be undone.`;
          if (window.confirm(question)) onDelete({ start, end });
        }}
      >
        {field("From", from, setFrom)}
        {field("to", to, setTo)}
        <button type="submit" disabled={start === null || end === null || start >= end}>
          Delete forever
        </button>
      </form>
    </details>
  );
}
