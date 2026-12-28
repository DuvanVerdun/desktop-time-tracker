import { expect, test } from "vitest";
import { appColor, appName } from "./apps";

test("names are readable", () => {
  expect(appName("chrome.exe")).toBe("Chrome");
  expect(appName(null)).toBe("Away");
});

test("an app always has the same color, whatever its case", () => {
  expect(appColor("Code.exe")).toBe(appColor("code.EXE"));
  expect(appColor("Code.exe")).toMatch(/^var\(--series-[1-8]\)$/);
});
