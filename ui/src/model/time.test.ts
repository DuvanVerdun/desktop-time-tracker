import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import {
  dayRange,
  describePeriod,
  formatMoment,
  PERIODS,
  periodOfLength,
  periodRange,
  readTime,
  formatDuration,
  fromDateInput,
  HOUR,
  MINUTE,
  ticks,
  toDateInput,
} from "./time";

const noon = new Date(2026, 0, 31, 12).getTime();

beforeEach(() => {
  vi.useFakeTimers({ now: noon });
});

afterEach(() => {
  vi.useRealTimers();
});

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
    expect(fromDateInput("2026-01-31")).toBe(noon);
    expect(fromDateInput("")).toBeNull();
  });
});

test.each([
  [9_000, "9s"],
  [MINUTE + 5_000, "1m 5s"],
  [25 * MINUTE + 5_000, "25m"],
  [120.5 * HOUR, "120h"],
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
  expect(describePeriod(week, "week")).toBe("Feb 23 – Mar 1");
  expect(describePeriod(periodRange(sunday, "week", 1), "week")).toBe("Mar 2 – 8");

  const lastMonth = periodRange(sunday, "month", -1);
  expect(lastMonth.end).toBe(new Date(2026, 2, 1).getTime());
  expect(describePeriod(lastMonth, "month")).toBe("February 2026");

  const lastYear = periodRange(sunday, "year", -1);
  expect(lastYear).toEqual({
    start: new Date(2025, 0, 1).getTime(),
    end: new Date(2026, 0, 1).getTime(),
  });
  expect(describePeriod(lastYear, "year")).toBe("2025");
});

test("reads a time of a day, where the last midnight is its end", () => {
  const day = dayRange(noon);
  expect(readTime(day, "12:00")).toBe(noon);
  expect(readTime(day, "00:00:01")).toBe(day.start + 1000);
  expect(readTime(day, "00:00")).toBe(day.start);
  expect(readTime(day, "00:00:00", true)).toBe(day.end);
  expect(readTime(day, "")).toBeNull();
  expect(formatMoment(noon)).toBe("Jan 31, 12:00");
});

test("shows the year only for past years", () => {
  const newYear = new Date(2026, 0, 1).getTime();
  const day = dayRange(newYear);
  const week = periodRange(newYear, "week");
  expect(describePeriod(day, "day")).toBe("Thursday, January 1");
  expect(describePeriod(week, "week")).toBe("Dec 29, 2025 – Jan 4, 2026");
  expect(describePeriod(periodRange(newYear, "week", -1), "week")).toBe("Dec 22 – 28, 2025");
  expect(describePeriod(dayRange(newYear, -1), "day")).toBe("Wednesday, December 31, 2025");
  expect(formatMoment(newYear - MINUTE)).toBe("Dec 31, 2025, 23:59");

  vi.setSystemTime(new Date(2025, 11, 30));
  expect(describePeriod(week, "week")).toBe("Dec 29 – Jan 4");
});

test("days can start later, so the night belongs to the day before", () => {
  const calendar = { dayStart: 4, weekStart: "sunday" } as const;
  const night = new Date(2026, 1, 1, 2).getTime();
  const day = dayRange(night, 0, calendar);
  expect(day).toEqual({
    start: new Date(2026, 0, 31, 4).getTime(),
    end: new Date(2026, 1, 1, 4).getTime(),
  });
  expect(describePeriod(day, "day")).toBe("Saturday, January 31");
  expect(describePeriod(periodRange(night, "month", 0, calendar), "month")).toBe("January 2026");
  const week = periodRange(night, "week", 0, calendar);
  expect(describePeriod(week, "week")).toBe("Jan 25 – 31");
  expect(week.end).toBe(day.end);

  expect(readTime(day, "02:00")).toBe(night);
  expect(readTime(day, "12:00")).toBe(noon);
  expect(readTime(day, "04:00")).toBe(day.start);
  expect(readTime(day, "04:00", true)).toBe(day.end);
});

test("a period is recognized by its length", () => {
  for (const period of PERIODS) {
    const { start, end } = periodRange(noon, period);
    expect(periodOfLength(end - start)).toBe(period);
  }
  expect(periodOfLength(4 * 24 * HOUR)).toBe("week");
});
