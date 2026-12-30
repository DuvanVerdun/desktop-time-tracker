import { useEffect, useState } from "react";

function toSlug(name: string): string {
  return name.toLowerCase().replaceAll(" ", "-");
}

function readParts(): string[] {
  return window.location.hash.slice(1).split("/");
}

function readOption<Option extends string>(
  options: readonly [Option, ...Option[]],
  level: number,
): Option {
  return options.find((name) => toSlug(name) === readParts()[level]) ?? options[0];
}

/**
 * Remembers a choice in the address, so reloading and going back work.
 * @param options - Without a choice in the address, the first one is used.
 * @param level - The place in the address, such as 1 for `privacy` in `#settings/privacy`.
 */
export function useHashPart<Option extends string>(
  options: readonly [Option, ...Option[]],
  level: number,
): [Option, (option: Option) => void] {
  const [chosen, setChosen] = useState(() => readOption(options, level));
  useEffect(() => {
    const onChange = () => {
      setChosen(readOption(options, level));
    };
    window.addEventListener("hashchange", onChange);
    return () => {
      window.removeEventListener("hashchange", onChange);
    };
  }, [options, level]);
  const open = (next: Option) => {
    window.location.hash = [...readParts().slice(0, level), toSlug(next)].join("/");
    setChosen(next);
  };
  return [chosen, open];
}
