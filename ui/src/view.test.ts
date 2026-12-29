import { describe, expect, test } from "vitest";
import type { Block } from "./api";
import { HOUR, MINUTE } from "./time";
import { fitTo, pan, zoom } from "./view";

const day = { start: 0, end: 24 * HOUR };

describe("zoom", () => {
  test("keeps the chosen moment in place", () => {
    expect(zoom({ start: 0, end: 10 * HOUR }, 0.5, 4 * HOUR, day)).toEqual({
      start: 2 * HOUR,
      end: 7 * HOUR,
    });
  });

  test("never leaves the day or gets too short", () => {
    expect(zoom({ start: HOUR, end: 20 * HOUR }, 10, 5 * HOUR, day)).toEqual(day);
    const tiny = zoom({ start: 0, end: 3 * MINUTE }, 0.01, 0, day);
    expect(tiny.end - tiny.start).toBe(2 * MINUTE);
  });
});

test("pan stops at the edges of the day", () => {
  expect(pan({ start: HOUR, end: 2 * HOUR }, -5 * HOUR, day)).toEqual({ start: 0, end: HOUR });
  expect(pan({ start: HOUR, end: 2 * HOUR }, 50 * HOUR, day).end).toBe(day.end);
});

test("fitTo shows the hours with activity", () => {
  const blocks: Block[] = [
    {
      start: 9.4 * HOUR,
      end: 10 * HOUR,
      window: null,
      watching: false,
      category: 0,
      categoryChosen: false,
      entry: 0,
      label: "",
    },
    {
      start: 12 * HOUR,
      end: 12.2 * HOUR,
      window: null,
      watching: false,
      category: 0,
      categoryChosen: false,
      entry: 0,
      label: "",
    },
  ];
  expect(fitTo(blocks, day)).toEqual({ start: 9 * HOUR, end: 13 * HOUR });
  expect(fitTo([], day)).toEqual(day);
});
