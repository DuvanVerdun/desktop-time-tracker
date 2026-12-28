import { useEffect, useState } from "react";
import { dayRange, MINUTE, type Range } from "./time";

/** Returns the current local day, and changes it after midnight. */
export function useToday(): Range {
  const [today, setToday] = useState(() => dayRange(Date.now()));
  useEffect(() => {
    const timer = setInterval(() => {
      const now = dayRange(Date.now());
      setToday((shown) => (shown.start === now.start ? shown : now));
    }, MINUTE);
    return () => {
      clearInterval(timer);
    };
  }, []);
  return today;
}
