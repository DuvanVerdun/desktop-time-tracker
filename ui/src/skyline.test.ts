import { expect, test } from "vitest";
import { hillPath, layersOfParts, pointsOfDay, smooth, toSlopes } from "./skyline";
import { toPart } from "./parts";
import { HOUR, MINUTE } from "./time";

test("longer sessions are higher, and time away is flat", () => {
  const points = pointsOfDay(
    [
      { start: 0, end: 2 * HOUR, blocks: [], category: 1 },
      { start: 2 * HOUR, end: 3 * HOUR, blocks: [], category: null },
      { start: 3 * HOUR, end: 3 * HOUR + 10 * MINUTE, blocks: [], category: 2 },
    ],
    { start: 0, end: 4 * HOUR },
  );
  expect(points).toHaveLength(48);
  expect(points[0]?.category).toBe(1);
  expect(points[12]?.height).toBeCloseTo(1, 2);
  expect(points[24]).toEqual({ height: 0, category: null });
  expect(points[36]?.height).toBeLessThan(1 / 3);
});

test("each category stands on the ones before it", () => {
  const part = toPart({ start: 0, end: 1 }, [
    { id: 1, total: 10 },
    { id: 2, total: 30 },
  ]);
  const month = Array.from({ length: 28 }, () => part);
  const [bottom, top] = layersOfParts(month, [2, 1]);
  expect(bottom?.category).toBe(2);
  expect(bottom?.heights[0]).toBeCloseTo(0.75);
  expect(top?.heights[0]).toBeCloseTo(1);
});

test("the days of a week are separate hills", () => {
  const part = toPart({ start: 0, end: 1 }, [{ id: 1, total: 10 }]);
  const [layer] = layersOfParts([part, part], [1]);
  expect(layer?.heights[6]).toBeGreaterThan(0.9);
  expect(layer?.heights[12]).toBeLessThan(0.6);
  expect(layer?.heights[18]).toBeGreaterThan(0.9);
});

test("smoothing rounds a step, and keeps the edges", () => {
  const hills = smooth([0, 0, 0, 1, 1, 1], 1);
  expect(hills[0]).toBe(0);
  expect(hills[2]).toBeGreaterThan(0);
  expect(hills[2]).toBeLessThan(1);
  expect(hills.at(-1)).toBe(1);
});

test("the path starts and ends at the ground", () => {
  expect(hillPath([0, 1, 0], 10, 5)).toBe("M0 5L0.0 5.0L5.0 0.0L10.0 5.0L10 5Z");
});

test("neighbors of one category share a slope", () => {
  const point = (category: number | null) => ({ height: 1, category });
  expect(toSlopes([point(1), point(1), point(null), point(1)])).toEqual([
    { from: 0, to: 0.5, category: 1 },
    { from: 0.75, to: 1, category: 1 },
  ]);
});
