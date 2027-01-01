import { expect, test } from "vitest";
import type { Block } from "../api";
import { MINUTE } from "../model/time";
import { findVisit, groupShort, longestVisit, toVisits } from "./visits";

const block = (start: number, end: number, app: string | null, label = ""): Block => ({
  start: start * MINUTE,
  end: end * MINUTE,
  window: app === null ? null : { app, name: app, title: "", address: "", website: "" },
  watching: false,
  category: 0,
  categoryChosen: false,
  entry: 0,
  label,
});

test("blocks of one app in a row are one visit, and coming back is a new one", () => {
  const visits = toVisits([
    block(0, 5, "a"),
    block(5, 9, "a"),
    block(9, 10, "b"),
    block(10, 12, "a"),
    block(20, 25, "a"),
    block(25, 40, null, "Lunch"),
    block(40, 45, null),
  ]);
  expect(visits.map(({ name, start, end }) => [name, start / MINUTE, end / MINUTE])).toEqual([
    ["a", 0, 9],
    ["b", 9, 10],
    ["a", 10, 12],
    ["a", 20, 25],
    ["Lunch", 25, 40],
    ["Away", 40, 45],
  ]);
});

test("only short visits next to each other share a group", () => {
  const visits = toVisits([
    block(0, 10, "a"),
    block(10, 11, "b"),
    block(11, 12, "c"),
    block(12, 13, null),
    block(13, 14, "b"),
    block(14, 30, "a"),
  ]);
  const groups = groupShort(visits, 2 * MINUTE);
  expect(groups.map((group) => group.map(({ name }) => name))).toEqual([
    ["a"],
    ["b", "c"],
    ["Away"],
    ["b"],
    ["a"],
  ]);
});

test("the longest visit is never time away", () => {
  const visits = toVisits([block(0, 5, "a"), block(5, 12, "b"), block(12, 90, null)]);
  expect(longestVisit(visits)?.name).toBe("b");
  expect(longestVisit([])).toBeNull();
});

test("finds the visit to a place at some time", () => {
  const visits = toVisits([block(0, 5, "a"), block(5, 12, "b"), block(12, 20, "a")]);
  const at = (place: string, start: number) =>
    findVisit(visits, { place, start: start * MINUTE, end: (start + 1) * MINUTE });
  expect(at("a", 13)?.start).toBe(12 * MINUTE);
  expect(at("b", 13)).toBeNull();
});
