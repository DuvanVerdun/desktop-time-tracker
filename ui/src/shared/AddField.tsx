import { useState } from "react";

interface Props {
  /** What the field asks for. */
  label: string;
  placeholder?: string;
  /** The id of a list of values to suggest. */
  suggestions?: string;
  /** Receives what was written, without spaces around it. It is never empty. */
  onAdd: (text: string) => void;
}

/** A text field that adds one thing at a time. */
export function AddField({ label, placeholder = label, suggestions, onAdd }: Props) {
  const [text, setText] = useState("");
  return (
    <form
      className="line"
      onSubmit={(event) => {
        event.preventDefault();
        if (text.trim() === "") return;
        onAdd(text.trim());
        setText("");
      }}
    >
      <input
        aria-label={label}
        placeholder={placeholder}
        list={suggestions}
        value={text}
        onChange={(event) => {
          setText(event.target.value);
        }}
      />
      <button type="submit">Add</button>
    </form>
  );
}
