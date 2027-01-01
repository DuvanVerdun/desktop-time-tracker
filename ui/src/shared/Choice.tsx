interface Props<Option extends string> {
  label: string;
  options: readonly Option[];
  chosen: Option;
  onChoose: (option: Option) => void;
}

/** A row of buttons to choose one of a few options. */
export function Choice<Option extends string>(props: Props<Option>) {
  const { label, options, chosen, onChoose } = props;
  return (
    <div className="tabs" role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option}
          aria-pressed={option === chosen}
          onClick={() => {
            onChoose(option);
          }}
        >
          {option.charAt(0).toUpperCase() + option.slice(1)}
        </button>
      ))}
    </div>
  );
}
