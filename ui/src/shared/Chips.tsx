/** One thing in a list that can be removed. */
export interface Chip {
  key: string | number;
  name: string;
  /** What to show, if it is more than the name. */
  text?: string;
  onRemove: () => void;
}

/** A list of short texts, each with a button to remove it. */
export function Chips({ chips }: { chips: Chip[] }) {
  return (
    <ul className="chips">
      {chips.map(({ key, name, text = name, onRemove }) => (
        <li key={key}>
          {text}
          <button aria-label={`Remove ${name}`} onClick={onRemove}>
            ✕
          </button>
        </li>
      ))}
    </ul>
  );
}
