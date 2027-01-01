import { useState } from "react";

interface Props {
  label: string;
  onSave: (label: string) => void;
}

/** A field to write what the user did while away. */
export function EditLabel({ label, onSave }: Props) {
  const [text, setText] = useState(label);
  return (
    <form
      className="line"
      onSubmit={(event) => {
        event.preventDefault();
        onSave(text.trim());
      }}
    >
      <input
        aria-label="What you did"
        placeholder="What did you do? (lunch)"
        value={text}
        onChange={(event) => {
          setText(event.target.value);
        }}
      />
      <button type="submit" disabled={text.trim() === label}>
        Save
      </button>
    </form>
  );
}
