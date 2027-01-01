import { expect, test } from "vitest";
import type { Block, Totals } from "../api";
import { dayRange } from "../model/time";
import { SampleTracker } from "./tracker";

const { start, end } = dayRange(Date.now());
const range = `from=${String(start)}&to=${String(end)}`;

function read(tracker: SampleTracker, path: string): unknown {
  return tracker.answer(`/api/${path}`, "GET", "");
}

test("invents the same day each time, and its totals match its blocks", () => {
  const tracker = new SampleTracker();
  const timeline = read(tracker, `timeline?${range}`) as { blocks: Block[] };
  expect(read(new SampleTracker(), `timeline?${range}`)).toEqual(timeline);

  const active = timeline.blocks
    .filter(({ window }) => window)
    .reduce((sum, block) => sum + block.end - block.start, 0);
  const totals = read(tracker, `totals?${range}`) as Totals;
  expect(totals.places.reduce((sum, { total }) => sum + total, 0)).toBe(active);
  expect(totals.categories.reduce((sum, { total }) => sum + total, 0)).toBe(active);
  expect(read(tracker, `active-time?${range}`)).toEqual({ total: active });
});

test("changes only itself", () => {
  const tracker = new SampleTracker();
  tracker.answer("/api/categories/1", "PUT", JSON.stringify({ name: "Job" }));
  tracker.answer(`/api/entries?${range}`, "DELETE", "");
  expect(JSON.stringify(read(tracker, "categories"))).toContain("Job");
  expect(read(tracker, `timeline?${range}`)).toEqual({ blocks: [] });
  expect(JSON.stringify(read(new SampleTracker(), "categories"))).not.toContain("Job");
});
