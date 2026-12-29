import { expect, test } from "vitest";
import { placeColor } from "./apps";

test("an app always has the same color, whatever its case", () => {
  expect(placeColor("Code.exe")).toBe(placeColor("code.EXE"));
  expect(placeColor("Code.exe")).toMatch(/^var\(--series-[1-8]\)$/);
});
