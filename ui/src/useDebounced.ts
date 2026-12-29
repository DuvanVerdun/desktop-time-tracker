import { useEffect, useState } from "react";

const WAIT_MS = 250;

/** Returns a value once it has stopped changing for a moment. */
export function useDebounced<Value>(value: Value): Value {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => {
      setSettled(value);
    }, WAIT_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [value]);
  return settled;
}
