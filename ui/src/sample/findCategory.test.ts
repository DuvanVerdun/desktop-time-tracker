import { expect, test } from "vitest";
import type { Category } from "../api";
import { OTHER } from "../model/categories";
import { findCategory } from "./findCategory";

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
const window = { app: "browser.exe", name: "Browser", title: "", address: "", website: "" };

test("a title wins over a website, and a website over an app", () => {
  expect(findCategory(categories, window)).toBe(1);
  expect(findCategory(categories, { ...window, website: "www.learn.example.com" })).toBe(2);
  expect(findCategory(categories, { ...window, website: "www.example.com" })).toBe(1);
  expect(findCategory(categories, { ...window, title: "a course" })).toBe(2);
});

test("a window without rules is Other", () => {
  expect(
    findCategory(categories, { ...window, app: "a.exe", name: "A", website: "notexample.com" }),
  ).toBe(OTHER);
});
