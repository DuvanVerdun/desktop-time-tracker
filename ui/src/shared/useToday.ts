import { useEffect, useState } from "react";
import type { Calendar } from "../model/calendar";
import { dayRange, MINUTE, type Range } from "../model/time";

/** Returns the current local day, and changes it when the next one starts. */
export function useToday(calendar: Calendar): Range {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => {
      setNow(Date.now());
    }, MINUTE);
    return () => {
      clearInterval(timer);
    };
  }, []);
  return dayRange(now, 0, calendar);
}
