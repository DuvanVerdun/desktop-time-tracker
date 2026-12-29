import { useCallback, useEffect, useState } from "react";
import { getStatus, getTimeline, type Block, type Status } from "./api";
import type { Range } from "./time";

const REFRESH_MS = 10_000;

/** The data of the page and how to change it. */
export interface TimelineData {
  /** Null until the first answer for the day arrives. */
  blocks: Block[] | null;
  status: Status | null;
  error: string | null;
  /** Runs a change and shows the status it returns. */
  change: (action: Promise<Status>) => void;
}

function describe(problem: unknown): string {
  return problem instanceof TypeError
    ? "Can't reach the tracker. Is it running?"
    : String(problem instanceof Error ? problem.message : problem);
}

/** Loads a day and keeps it up to date. */
export function useTimeline(day: Range): TimelineData {
  const [loaded, setLoaded] = useState<{ start: number; blocks: Block[] } | null>(null);
  const [status, setStatus] = useState<Status | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { start, end } = day;

  useEffect(() => {
    let isCurrent = true;
    const load = async () => {
      try {
        const [blocks, newStatus] = await Promise.all([getTimeline(start, end), getStatus()]);
        if (!isCurrent) return;
        setLoaded({ start, blocks });
        setStatus(newStatus);
        setError(null);
      } catch (problem) {
        if (isCurrent) setError(describe(problem));
      }
    };
    void load();
    const timer = setInterval(() => void load(), REFRESH_MS);
    return () => {
      isCurrent = false;
      clearInterval(timer);
    };
  }, [start, end]);

  const change = useCallback((action: Promise<Status>) => {
    action.then(setStatus, (problem: unknown) => {
      setError(describe(problem));
    });
  }, []);

  return { blocks: loaded?.start === start ? loaded.blocks : null, status, error, change };
}
