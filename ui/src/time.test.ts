import { describe, expect, test } from "vitest";
import {
  dayRange,
  describePeriod,
  periodRange,
  formatDuration,
  fromDateInput,
  HOUR,
  MINUTE,
  ticks,
  toDateInput,
} from "./time";

const noon = new Date(2026, 0, 31, 12).getTime();

describe("days", () => {
  test("go from midnight to midnight, also into the next month", () => {
    expect(dayRange(noon)).toEqual({
      start: new Date(2026, 0, 31).getTime(),
      end: new Date(2026, 1, 1).getTime(),
    });
    expect(dayRange(noon, 1).start).toBe(new Date(2026, 1, 1).getTime());
  });

  test("survive a trip through a date input", () => {
    expect(toDateInput(noon)).toBe("2026-01-31");
    expect(fromDateInput("2026-01-31")).toBe(dayRange(noon).start);
    expect(fromDateInput("")).toBeNull();
  });
});

test.each([
  [9_000, "9s"],
  [MINUTE + 5_000, "1m 5s"],
  [HOUR + 5 * MINUTE, "1h 5m"],
])("writes %i ms as %s", (ms, text) => {
  expect(formatDuration(ms)).toBe(text);
});

test("ticks are round local times inside the range", () => {
  const nine = new Date(2026, 0, 31, 9).getTime();
  expect(ticks({ start: nine + 5 * MINUTE, end: nine + HOUR }, 4)).toEqual([
    nine + 15 * MINUTE,
    nine + 30 * MINUTE,
    nine + 45 * MINUTE,
    nine + HOUR,
  ]);
});

test("a week goes from Monday to Sunday, and a month from its first day", () => {
  const sunday = new Date(2026, 2, 1, 15).getTime();
  const week = periodRange(sunday, "week");
  expect(week).toEqual({
    start: new Date(2026, 1, 23).getTime(),
    end: new Date(2026, 2, 2).getTime(),
  });
  expect(describePeriod(week, "week")).toBe("23 February to 1 March");
  expect(describePeriod(periodRange(sunday, "week", 1), "week")).toBe("2 to 8 March");

  const lastMonth = periodRange(sunday, "month", -1);
  expect(lastMonth.end).toBe(new Date(2026, 2, 1).getTime());
  expect(describePeriod(lastMonth, "month")).toBe("February 2026");
});
