import { expect, test } from "vitest";
import type { Block } from "../api";
import { HOUR } from "./time";
import { fitTo } from "./view";

const day = { start: 0, end: 24 * HOUR };

test("fitTo shows the hours with activity", () => {
  const blocks: Block[] = [
    {
      start: 9.4 * HOUR,
      end: 10 * HOUR,
      window: null,
      watching: false,
      category: 0,
      categoryChosen: false,
      entry: 0,
      label: "",
    },
    {
      start: 12 * HOUR,
      end: 12.2 * HOUR,
      window: null,
      watching: false,
      category: 0,
      categoryChosen: false,
      entry: 0,
      label: "",
    },
  ];
  expect(fitTo(blocks, day)).toEqual({ start: 9 * HOUR, end: 13 * HOUR });
  expect(fitTo([], day)).toEqual(day);
});
