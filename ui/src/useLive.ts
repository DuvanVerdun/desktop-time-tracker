import { useCallback, useEffect, useState } from "react";

const REFRESH_MS = 10_000;

/** Data from the tracker that stays up to date. */
export interface Live<Data> {
  /** Null until the first answer arrives. */
  data: Data | null;
  error: string | null;
  /** Reads the data again now. */
  reload: () => void;
}

/** Explains a problem in words for the user. */
export function describeProblem(problem: unknown): string {
  return problem instanceof TypeError
    ? "Can't reach the tracker. Is it running?"
    : String(problem instanceof Error ? problem.message : problem);
}

/** Loads data now and every few seconds. Data from an earlier `load` is never shown. */
export function useLive<Data>(load: () => Promise<Data>): Live<Data> {
  const [loaded, setLoaded] = useState<{ by: typeof load; data: Data } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [asked, setAsked] = useState(0);

  useEffect(() => {
    let isCurrent = true;
    const refresh = async () => {
      try {
        const data = await load();
        if (!isCurrent) return;
        setLoaded({ by: load, data });
        setError(null);
      } catch (problem) {
        if (isCurrent) setError(describeProblem(problem));
      }
    };
    void refresh();
    const timer = setInterval(() => void refresh(), REFRESH_MS);
    return () => {
      isCurrent = false;
      clearInterval(timer);
    };
  }, [load, asked]);

  const reload = useCallback(() => {
    setAsked((times) => times + 1);
  }, []);
  return { data: loaded?.by === load ? loaded.data : null, error, reload };
}
