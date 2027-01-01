import { expect, test } from "vitest";
import { isFaded, mostlyIn, OTHER } from "./categories";

test("an app has the category of most of its time, not of its biggest website", () => {
  const place = (category: number, total: number) => ({
    app: "browser.exe",
    name: "Browser",
    website: "",
    category,
    total,
  });
  expect(mostlyIn([place(2, 3), place(1, 2), place(1, 2)])).toBe(1);
  expect(mostlyIn([])).toBe(OTHER);
});

test("fades every category but the one that is pointed at", () => {
  expect(isFaded(1, null)).toBe(false);
  expect(isFaded(1, 1)).toBe(false);
  expect(isFaded(1, 2)).toBe(true);
});
