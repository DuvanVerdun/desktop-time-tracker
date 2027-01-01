import { expect, test } from "vitest";
import type { Block } from "../api";
import { DEFAULT_CALENDAR } from "../model/calendar";
import { HOUR, MINUTE, periodRange } from "../model/time";
import { partOfBlocks, splitPeriod } from "./parts";

const block = (start: number, end: number, category: number | null): Block => ({
  start: start * MINUTE,
  end: end * MINUTE,
  window:
    category === null ? null : { app: "a.exe", name: "A", title: "", address: "", website: "" },
  watching: false,
  category: category ?? 0,
  categoryChosen: false,
  entry: 0,
  label: "",
});

test("splits each period into the parts below it", () => {
  const moment = new Date(2026, 0, 15, 12).getTime();
  const count = (period: "day" | "week" | "month" | "year") =>
    splitPeriod(periodRange(moment, period, 0, DEFAULT_CALENDAR), period, DEFAULT_CALENDAR).length;
  expect([count("day"), count("week"), count("month"), count("year")]).toEqual([24, 7, 31, 12]);
});

test("adds up only the active time inside a part, with Other at the end", () => {
  const blocks = [block(0, 20, 0), block(20, 40, null), block(40, 90, 2)];
  expect(partOfBlocks(blocks, { start: 0, end: HOUR })).toEqual({
    start: 0,
    end: HOUR,
    total: 40 * MINUTE,
    categories: [
      { id: 2, total: 20 * MINUTE },
      { id: 0, total: 20 * MINUTE },
    ],
  });
});
