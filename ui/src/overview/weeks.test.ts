import { expect, test } from "vitest";
import { DEFAULT_CALENDAR } from "../model/calendar";
import { dayRange } from "../model/time";
import { toPart } from "./parts";
import { columnOf, toWeeks } from "./weeks";

const calendar = DEFAULT_CALENDAR;
const thursday = new Date(2026, 0, 1, 12).getTime();
const days = Array.from({ length: 31 }, (_, index) =>
  toPart(dayRange(thursday, index, calendar), [{ id: (index % 2) + 1, total: 1 }]),
);

test("a month has a short first and last week", () => {
  const weeks = toWeeks(days, calendar);
  expect(weeks.map(({ total }) => total)).toEqual([4, 7, 7, 7, 6]);
  expect(weeks[0]?.categories).toEqual([
    { id: 1, total: 2 },
    { id: 2, total: 2 },
  ]);
  expect(weeks.at(-1)?.end).toBe(days.at(-1)?.end);
});

test("days stand under their weekday", () => {
  expect(days.slice(0, 5).map((day) => columnOf(day, calendar))).toEqual([3, 4, 5, 6, 0]);
});
