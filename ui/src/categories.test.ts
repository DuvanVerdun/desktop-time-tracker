import { expect, test } from "vitest";
import type { Category } from "./api";
import { findCategory, mostlyIn, OTHER } from "./categories";

const categories: Category[] = [
  {
    id: 1,
    name: "Work",
    rules: [
      { id: 1, kind: "app", value: "Browser" },
      { id: 2, kind: "website", value: "example.com" },
    ],
  },
  {
    id: 2,
    name: "Learning",
    rules: [
      { id: 3, kind: "website", value: "learn.example.com" },
      { id: 4, kind: "title", value: "Course" },
    ],
  },
];
const window = { app: "browser.exe", name: "Browser", website: "" };

test("a title wins over a website, and a website over an app", () => {
  expect(findCategory(categories, window)).toBe(1);
  expect(findCategory(categories, { ...window, website: "www.learn.example.com" })).toBe(2);
  expect(findCategory(categories, { ...window, website: "www.example.com" })).toBe(1);
  expect(findCategory(categories, { ...window, title: "a course" })).toBe(2);
});

test("a window without rules is Other", () => {
  expect(findCategory(categories, { app: "a.exe", name: "A", website: "notexample.com" })).toBe(
    OTHER,
  );
});

test("an app has the category of most of its time, not of its biggest website", () => {
  const place = (website: string, total: number) => ({ ...window, website, total });
  const places = [place("learn.example.com", 3), place("example.com", 2), place("", 2)];
  expect(mostlyIn(categories, places)).toBe(1);
  expect(mostlyIn(categories, [])).toBe(OTHER);
});
