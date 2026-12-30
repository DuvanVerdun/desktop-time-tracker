import type { Range } from "./time";

/** A place on the ring, from 0 at the top to 1 after a full turn clockwise. */
export type Turn = number;

const FULL_TURN = 0.9999;

/** Returns where a moment is in a range, as a part of a turn. */
export function turnOf(moment: number, { start, end }: Range): Turn {
  return Math.min(Math.max((moment - start) / (end - start), 0), 1);
}

/** Returns the point at a distance from the center of the ring. */
export function pointAt(turn: Turn, radius: number): { x: number; y: number } {
  const angle = (turn - 0.25) * 2 * Math.PI;
  return { x: radius * Math.cos(angle), y: radius * Math.sin(angle) };
}

/** Writes the SVG path of an arc around the center. */
export function arcPath(from: Turn, to: Turn, radius: number): string {
  const end = Math.min(to, from + FULL_TURN);
  const point = (turn: Turn) => {
    const { x, y } = pointAt(turn, radius);
    return `${x.toFixed(2)} ${y.toFixed(2)}`;
  };
  const isLong = end - from > 0.5 ? "1" : "0";
  return `M${point(from)}A${String(radius)} ${String(radius)} 0 ${isLong} 1 ${point(end)}`;
}
