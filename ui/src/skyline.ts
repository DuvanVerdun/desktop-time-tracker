import type { Part } from "./parts";
import type { Session } from "./sessions";
import { MINUTE, type Range } from "./time";

const STEP = 5 * MINUTE;
const STEPS_PER_PART = 12;
const SMOOTHING = 5;
const MOST_SEPARATE_HILLS = 12;
const VALLEY = 0.3;
const SHOULDER = 0.6;
const TALLEST_FROM = 90 * MINUTE;

/** One point of the skyline. */
export interface Point {
  /** From 0 to 1. */
  height: number;
  /** Null where nothing happened. */
  category: number | null;
}

/** A piece of the skyline in one color, with its place from 0 to 1. */
export interface Slope {
  from: number;
  to: number;
  category: number;
}

/** Turns a day into points. Longer sessions are higher hills. */
export function pointsOfDay(sessions: Session[], view: Range): Point[] {
  return Array.from({ length: Math.ceil((view.end - view.start) / STEP) }, (_, index) => {
    const middle = view.start + (index + 0.5) * STEP;
    const session = sessions.find(({ start, end }) => start <= middle && middle < end);
    if (!session || session.category === null) return { height: 0, category: null };
    const share = Math.min((session.end - session.start) / TALLEST_FROM, 1);
    const progress = (middle - session.start) / (session.end - session.start);
    const bend = SHOULDER + (1 - SHOULDER) * Math.sin(progress * Math.PI);
    return { height: Math.sqrt(share) * bend, category: session.category };
  });
}

/** The hills of one category, on top of the ones before it. */
export interface Layer {
  category: number;
  heights: number[];
}

/**
 * Turns days or months into layers, one per category. More active time is higher. The days of a
 * week and the months of a year are separate hills.
 */
export function layersOfParts(parts: Part[], order: number[]): Layer[] {
  const top = Math.max(...parts.map(({ total }) => total), 1);
  const areSeparate = parts.length <= MOST_SEPARATE_HILLS;
  const bend = (step: number) =>
    areSeparate ? VALLEY + (1 - VALLEY) * Math.sin(((step + 0.5) / STEPS_PER_PART) * Math.PI) : 1;
  return order.map((category, index) => {
    const below = new Set(order.slice(0, index + 1));
    const heights = parts.flatMap(({ categories }) => {
      const height = categories.reduce(
        (sum, { id, total }) => sum + (below.has(id) ? total : 0),
        0,
      );
      return Array.from({ length: STEPS_PER_PART }, (_, step) => (height / top) * bend(step));
    });
    return { category, heights: smooth(heights, areSeparate ? 1 : SMOOTHING) };
  });
}

/** Rounds steps into hills. */
export function smooth(heights: number[], reach: number): number[] {
  const average = (values: number[]) =>
    values.map((_, index) => {
      let sum = 0;
      for (let near = index - reach; near <= index + reach; near++) {
        sum += values[Math.min(Math.max(near, 0), values.length - 1)] ?? 0;
      }
      return sum / (2 * reach + 1);
    });
  return average(average(heights));
}

/** Writes the SVG path of the hills, closed at the ground. */
export function hillPath(heights: number[], width: number, height: number): string {
  const step = width / Math.max(heights.length - 1, 1);
  const line = heights
    .map((value, index) => `L${(index * step).toFixed(1)} ${((1 - value) * height).toFixed(1)}`)
    .join("");
  return `M0 ${String(height)}${line}L${String(width)} ${String(height)}Z`;
}

/** Joins neighboring points of the same category. */
export function toSlopes(points: Point[]): Slope[] {
  const slopes: Slope[] = [];
  points.forEach(({ category }, index) => {
    if (category === null) return;
    const from = index / points.length;
    const to = (index + 1) / points.length;
    const last = slopes.at(-1);
    if (last?.category === category && last.to === from) last.to = to;
    else slopes.push({ from, to, category });
  });
  return slopes;
}
