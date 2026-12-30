import { expect, test } from "vitest";
import { arcPath, pointAt, spread } from "./arcs";

test("a turn goes once around, clockwise from the top", () => {
  expect(pointAt(0.25, 10).x).toBeCloseTo(10);
  expect(pointAt(0.5, 10).y).toBeCloseTo(10);
});

test("arcs over half a turn take the long way, and full ones stay visible", () => {
  expect(arcPath(0, 0.25, 10)).toBe("M0.00 -10.00A10 10 0 0 1 10.00 0.00");
  expect(arcPath(0, 0.75, 10)).toContain("0 1 1");
  expect(arcPath(0, 1, 10)).not.toContain("1 0.00 -10.00");
});

test("labels move apart but stay in order and inside the limit", () => {
  expect(spread([0, 5, 60], 20, 100)).toEqual([0, 20, 60]);
  expect(spread([80, 90, 95], 20, 100)).toEqual([60, 80, 100]);
});
