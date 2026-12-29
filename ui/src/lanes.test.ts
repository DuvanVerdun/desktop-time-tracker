import { expect, test } from "vitest";
import type { Block } from "./api";
import { titleTimes, toLanes, toMarks } from "./lanes";

const block = (start: number, end: number, app: string | null, title = ""): Block => ({
  start,
  end,
  window: app === null ? null : { app, name: app, title },
  watching: false,
});

test("lanes are sorted by use, with time away last", () => {
  const lanes = toLanes([
    block(0, 10, "a.exe"),
    block(10, 100, null),
    block(100, 130, "b.exe"),
    block(130, 135, "a.exe"),
  ]);
  expect(lanes.map(({ app, total }) => [app, total])).toEqual([
    ["b.exe", 30],
    ["a.exe", 15],
    [null, 90],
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
