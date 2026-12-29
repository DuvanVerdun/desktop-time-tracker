import { expect, test } from "vitest";
import { appColor } from "./apps";

test("an app always has the same color, whatever its case", () => {
  expect(appColor("Code.exe")).toBe(appColor("code.EXE"));
  expect(appColor("Code.exe")).toMatch(/^var\(--series-[1-8]\)$/);
});
