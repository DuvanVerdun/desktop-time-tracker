import { expect, test } from "vitest";
import { arcPath, pointAt, turnOf } from "./arcs";

test("a day goes once around, clockwise from the top", () => {
  const day = { start: 0, end: 24 };
  expect(turnOf(6, day)).toBe(0.25);
  expect(turnOf(30, day)).toBe(1);
  expect(pointAt(0.25, 10).x).toBeCloseTo(10);
  expect(pointAt(0.5, 10).y).toBeCloseTo(10);
});

test("arcs over half a turn take the long way, and full ones stay visible", () => {
  expect(arcPath(0, 0.25, 10)).toBe("M0.00 -10.00A10 10 0 0 1 10.00 0.00");
  expect(arcPath(0, 0.75, 10)).toContain("0 1 1");
  expect(arcPath(0, 1, 10)).not.toContain("1 0.00 -10.00");
});
