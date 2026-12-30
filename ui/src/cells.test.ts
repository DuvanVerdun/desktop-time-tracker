import { expect, test } from "vitest";
import type { Block } from "./api";
import { cellsOfDay, cellsOfParts, cellsOfWeek } from "./cells";
import { toPart } from "./parts";
import { HOUR, MINUTE } from "./time";

const block = (start: number, end: number, category: number): Block => ({
  start,
  end,
  window: { app: "a.exe", name: "A", title: "", address: "", website: "" },
  watching: false,
  category,
  categoryChosen: false,
  entry: 0,
  label: "",
});
const day = { start: 0, end: 24 * HOUR };
const strengths = (rows: { strength: number }[][]) =>
  rows.map((row) => row.map(({ strength }) => Number(strength.toFixed(2))));

test("a day has a row per category, in quarters of an hour", () => {
  const blocks = [block(9 * HOUR, 9 * HOUR + 20 * MINUTE, 1), block(9.5 * HOUR, 10 * HOUR, 2)];
  const totals = [
    { id: 2, total: 30 * MINUTE },
    { id: 1, total: 20 * MINUTE },
  ];
  expect(strengths(cellsOfDay(blocks, day, totals))).toEqual([
    [0, 0, 1, 1],
    [1, 0.33, 0, 0],
  ]);
});

test("a week shows the same hours for each day, in the color of the main category", () => {
  const next = { start: day.end, end: 2 * day.end };
  const rows = cellsOfWeek(
    [block(9 * HOUR, 10 * HOUR, 1), block(34 * HOUR, 35 * HOUR, 2)],
    [day, next],
  );
  expect(rows.map((row) => row.map(({ category }) => category))).toEqual([
    [1, 1, null, null],
    [null, null, 2, 2],
  ]);
  expect(cellsOfWeek([], [day])).toEqual([[]]);
});

test("longer periods compare every square with the fullest one", () => {
  const parts = [toPart(day, [{ id: 1, total: 4 }]), toPart(day, [{ id: 1, total: 1 }])];
  expect(strengths(cellsOfParts(parts, [{ id: 1, total: 5 }]))).toEqual([[1, 0.25]]);
});
