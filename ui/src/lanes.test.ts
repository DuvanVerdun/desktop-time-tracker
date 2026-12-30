import { expect, test } from "vitest";
import type { Block } from "./api";
import { titleTimes, toLanes, toMarks, toRuns } from "./lanes";

const block = (start: number, end: number, app: string | null, title = ""): Block => ({
  start,
  end,
  window: app === null ? null : { app, name: app, title, address: "", website: "" },
  watching: false,
  category: 0,
  categoryChosen: false,
  entry: 0,
  label: "",
});

test("lanes are sorted by use, with time away last", () => {
  const lanes = toLanes([
    block(0, 10, "a.exe"),
    block(10, 100, null),
    block(100, 130, "b.exe"),
    block(130, 135, "a.exe"),
  ]);
  expect(lanes.map(({ place, total }) => [place, total])).toEqual([
    ["b.exe", 30],
    ["a.exe", 15],
    [null, 90],
  ]);
});

test("a browser has one lane per website", () => {
  const page = (start: number, website: string): Block => ({
    ...block(start, start + 5, null),
    window: { app: "chrome.exe", name: "Chrome", title: "", address: "", website },
  });
  const lanes = toLanes([page(0, "a.com"), page(5, ""), page(10, "a.com")]);
  expect(lanes.map(({ place, name }) => [place, name])).toEqual([
    ["a.com", "a.com"],
    ["chrome.exe", "Chrome"],
  ]);
});

test("marks join small neighbors and keep large blocks apart", () => {
  const blocks = [
    block(0, 100, "a", "long"),
    block(100, 200, "a", "also long"),
    block(300, 302, "a", "x"),
    block(304, 306, "a", "y"),
    block(900, 950, "a", "outside"),
  ];
  const marks = toMarks(blocks, { start: 0, end: 500 }, 10);
  expect(marks.map(({ start, end, blocks: inside }) => [start, end, inside.length])).toEqual([
    [0, 100, 1],
    [100, 200, 1],
    [300, 306, 2],
  ]);
});

test("titleTimes adds up repeated titles", () => {
  expect(
    titleTimes([block(0, 5, "a", "x"), block(5, 20, "a", "y"), block(20, 25, "a", "x")]),
  ).toEqual([
    { title: "y", total: 15 },
    { title: "x", total: 10 },
  ]);
});

test("runs join apps of one category, but not across time away or another category", () => {
  const learning = { ...block(60, 70, "c.exe"), category: 2 };
  const runs = toRuns(
    [
      block(0, 10, "a.exe"),
      block(10, 20, "b.exe"),
      block(20, 50, null),
      block(50, 60, "a.exe"),
      learning,
    ],
    5,
  );
  expect(runs.map(({ start, end }) => [start, end])).toEqual([
    [0, 20],
    [50, 60],
    [60, 70],
  ]);
});
