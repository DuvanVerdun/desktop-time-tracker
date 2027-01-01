import { AddField } from "../shared/AddField";
import { Chips } from "../shared/Chips";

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
  return (
    <section className="card" aria-label={title}>
      <h2>{title}</h2>
      <p>{explanation}</p>
      <AddField label={label} placeholder={placeholder} onAdd={onAdd} />
      {words.length > 0 && (
        <Chips
          chips={words.map((word) => ({
            key: word,
            name: word,
            onRemove: () => {
              onRemove(word);
            },
          }))}
        />
      )}
    </section>
  );
}
