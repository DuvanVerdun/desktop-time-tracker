import { expect, test } from "vitest";
import { placeCards } from "./cardPlaces";

test("a very short card pushes the start of the next one, not its end", () => {
  const cards = [
    { start: 0, end: 1 },
    { start: 2, end: 100 },
    { start: 100, end: 150 },
  ];
  expect(placeCards(cards, 10)).toEqual([
    { start: 0, end: 10 },
    { start: 10, end: 100 },
    { start: 100, end: 150 },
  ]);
});

test("cards with room around them stay where they are", () => {
  const cards = [
    { start: 5, end: 6 },
    { start: 40, end: 60 },
  ];
  expect(placeCards(cards, 10)).toEqual([
    { start: 5, end: 15 },
    { start: 40, end: 60 },
  ]);
});
