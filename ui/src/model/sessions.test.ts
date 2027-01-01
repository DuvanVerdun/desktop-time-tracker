import { expect, test } from "vitest";
import type { Block } from "../api";
import { longestSession, mainPlaces, sessionTitle, toSessions } from "./sessions";
import { MINUTE } from "./time";

const block = (from: number, to: number, category: number | null, name = "A"): Block => ({
  start: from * MINUTE,
  end: to * MINUTE,
  window:
    category === null ? null : { app: `${name}.exe`, name, title: "", address: "", website: "" },
  watching: false,
  category: category ?? 0,
  categoryChosen: false,
  entry: 0,
  label: "",
});

const shapes = (blocks: Block[]) =>
  toSessions(blocks).map(({ start, end, category }) => [start / MINUTE, end / MINUTE, category]);

test("a quick look at something else does not end a session", () => {
  expect(shapes([block(0, 40, 1), block(40, 44, 2), block(44, 80, 1)])).toEqual([[0, 80, 1]]);
});

test("a short run joins its longest neighbor", () => {
  expect(shapes([block(0, 20, 1), block(20, 25, 2), block(25, 90, 3)])).toEqual([
    [0, 20, 1],
    [20, 90, 3],
  ]);
});

test("a break ends a session, and only a long one is shown", () => {
  expect(
    shapes([
      block(0, 30, 1),
      block(30, 38, null),
      block(38, 60, 1),
      block(60, 100, null),
      block(100, 103, 2),
    ]),
  ).toEqual([
    [0, 30, 1],
    [38, 60, 1],
    [60, 100, null],
    [100, 103, 2],
  ]);
});

test("time away is never the longest session", () => {
  const sessions = toSessions([block(0, 20, 1), block(20, 200, null), block(200, 260, 2)]);
  expect(longestSession(sessions)?.category).toBe(2);
  expect(longestSession([])).toBeNull();
});

test("a session is named after its most used apps, or its label", () => {
  const [active, away] = toSessions([
    block(0, 10, 1, "Mail"),
    block(10, 40, 1, "Editor"),
    block(40, 45, 1, "Notes"),
    { ...block(45, 90, null), label: "Lunch" },
  ]);
  expect(active && sessionTitle(active)).toBe("Editor and Mail");
  expect(away && sessionTitle(away)).toBe("Lunch");
});

test("a session is not named after something used for less than a minute", () => {
  const [session] = toSessions([block(0, 30, 1, "Editor"), block(30, 30.5, 1, "Search")]);
  expect(session && sessionTitle(session)).toBe("Editor");
});

test("the main places are the most used ones, not the first ones", () => {
  const blocks = [block(0, 0.5, 1, "Lock"), block(1, 5, 1, "Mail"), block(5, 40, 1, "Videos")];
  expect(mainPlaces(blocks, 3)).toEqual(["Videos", "Mail"]);
});
