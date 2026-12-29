import { useState } from "react";

interface Props {
  title: string;
  explanation: string;
  words: string[];
  /** What the text field asks for. */
  label: string;
  placeholder: string;
  onAdd: (word: string) => void;
  onRemove: (word: string) => void;
}

/** A setting that is a list of words, with a way to add and remove them. */
export function WordList({
  title,
  explanation,
  words,
  label,
  placeholder,
  onAdd,
  onRemove,
}: Props) {
  const [word, setWord] = useState("");
  return (
    <section className="card" aria-label={title}>
      <h2>{title}</h2>
      <p>{explanation}</p>
      <form
        className="line"
        onSubmit={(event) => {
          event.preventDefault();
          if (word.trim() === "") return;
          onAdd(word.trim());
          setWord("");
        }}
      >
        <input
          aria-label={label}
          placeholder={placeholder}
          value={word}
          onChange={(event) => {
            setWord(event.target.value);
          }}
        />
        <button type="submit">Add</button>
      </form>
      {words.length > 0 && (
        <ul className="chips">
          {words.map((item) => (
            <li key={item}>
              {item}
              <button
                aria-label={`Remove ${item}`}
                onClick={() => {
                  onRemove(item);
                }}
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
