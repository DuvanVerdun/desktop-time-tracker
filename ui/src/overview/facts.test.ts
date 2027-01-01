import { expect, test } from "vitest";
import type { Block } from "../api";
import { dayRange, HOUR } from "../model/time";
import { factsOf } from "./facts";
import { toPart } from "./parts";

const monday = dayRange(new Date(2026, 0, 5, 12).getTime());
const block = (from: number, to: number, isAway = false): Block => ({
  start: monday.start + from * HOUR,
  end: monday.start + to * HOUR,
  window: isAway ? null : { app: "a.exe", name: "A", title: "", address: "", website: "" },
  watching: false,
  category: 0,
  categoryChosen: false,
  entry: 0,
  label: "",
});

test("a day has its start, longest focus and time away", () => {
  const blocks = [block(8, 9), block(9, 10, true), block(10, 12), block(12, 13)];
  expect(factsOf("day", [], blocks).map(({ value }) => value)).toEqual(["08:00", "3h 0m", "1h 0m"]);
});

test("longer periods have their average and busiest part, without empty ones", () => {
  const parts = [2, 0, 4].map((hours, days) =>
    toPart(dayRange(monday.start, days), hours ? [{ id: 1, total: hours * HOUR }] : []),
  );
  expect(factsOf("week", parts, []).map(({ value }) => value)).toEqual([
    "3h 0m",
    "Wednesday",
    "2 of 3",
  ]);
});

test("nothing recorded has no facts", () => {
  expect(factsOf("day", [], [])).toEqual([]);
  expect(factsOf("week", [], [])).toEqual([]);
});
