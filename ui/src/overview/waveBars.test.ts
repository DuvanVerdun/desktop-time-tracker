import { expect, test } from "vitest";
import type { Block } from "../api";
import { HOUR, MINUTE } from "../model/time";
import { busyHours, toWave } from "./waveBars";

const block = (from: number, to: number, category: number | null): Block => ({
  start: from * MINUTE,
  end: to * MINUTE,
  window:
    category === null ? null : { app: "a.exe", name: "A", title: "", address: "", website: "" },
  watching: false,
  category: category ?? 0,
  categoryChosen: false,
  entry: 0,
  label: "",
});

test("longer without switching is taller, and time away is flat", () => {
  const wave = toWave([block(0, 90, 1), block(90, 100, 2), block(100, 110, null)], {
    start: 0,
    end: 110 * MINUTE,
  });
  expect(wave).toHaveLength(22);
  expect(wave[0]?.height).toBe(1);
  expect(wave[18]?.height).toBeCloseTo(1 / 3);
  expect(wave[20]).toMatchObject({ run: null, height: 0 });
});

test("busy hours fit every day", () => {
  const days = [0, 24].map((hour) => ({ start: hour * HOUR, end: (hour + 24) * HOUR }));
  const blocks = [
    block(8 * 60 + 20, 9 * 60, 1),
    block(24 * 60 + 10 * 60, 24 * 60 + 18 * 60 + 5, 1),
  ];
  expect(busyHours(blocks, days)).toEqual({ start: 8 * HOUR, end: 19 * HOUR });
  expect(busyHours([block(9 * 60, 9 * 60 + 20, 1)], days)).toEqual({
    start: 9 * HOUR,
    end: 17 * HOUR,
  });
  expect(busyHours([block(22 * 60, 23 * 60, 1)], days)).toEqual({
    start: 16 * HOUR,
    end: 24 * HOUR,
  });
  expect(busyHours([], days)).toEqual({ start: 0, end: 24 * HOUR });
});
