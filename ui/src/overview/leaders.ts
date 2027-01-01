import { pointAt, type Turn } from "./arcs";

/** A slice and its label, on the right half of the ring. */
export interface Stop {
  /** The middle of the slice, from 0 at the top to 0.5 at the bottom. */
  turn: Turn;
  labelY: number;
}

interface Point {
  x: number;
  y: number;
}

/** Where the lines may run, as distances from the center. */
interface Room {
  /** The track closest to the ring. */
  radius: number;
  /** Where the lines end, next to the labels. */
  labelX: number;
}

const TRACK_GAP = 4;
const ARC_STEP = 0.01;
const HIGHEST_EXIT = 0.95;

/** Returns where a track is as high as the label, or as close to it as it gets. */
function exitOf(labelY: number, radius: number): Turn {
  const height = Math.max(-HIGHEST_EXIT, Math.min(HIGHEST_EXIT, labelY / radius));
  return 0.25 + Math.asin(height) / (2 * Math.PI);
}

/** Gives each line that goes down a track outside those of the next slices it passes. */
function tracksDown(stops: Stop[], radius: number): number[] {
  const tracks: number[] = [];
  let next: Stop | undefined;
  for (const stop of stops.toReversed()) {
    const outer = (tracks[0] ?? 0) + 1;
    const exit = Math.max(
      exitOf(stop.labelY, radius),
      exitOf(stop.labelY, radius + outer * TRACK_GAP),
    );
    tracks.unshift(exit > stop.turn && next && next.turn <= exit ? outer : 0);
    next = stop;
  }
  return tracks;
}

function flip({ turn, labelY }: Stop): Stop {
  return { turn: 0.5 - turn, labelY: -labelY };
}

/**
 * Draws a line from each slice to its label. Lines run around the ring, so they never cross.
 * @param stops - From top to bottom, with the labels in the same order.
 * @return The corners of each line.
 */
export function leadersOf(stops: Stop[], { radius, labelX }: Room): Point[][] {
  const down = tracksDown(stops, radius);
  const up = tracksDown(stops.map(flip).toReversed(), radius).toReversed();
  return stops.map(({ turn, labelY }, index) => {
    const track = radius + Math.max(down[index] ?? 0, up[index] ?? 0) * TRACK_GAP;
    const length = exitOf(labelY, track) - turn;
    const steps = Math.max(1, Math.ceil(Math.abs(length) / ARC_STEP));
    const arc = Array.from({ length: steps + 1 }, (_, step) =>
      pointAt(turn + (length * step) / steps, track),
    );
    const exit = { ...pointAt(turn + length, track), y: labelY };
    return [pointAt(turn, radius - TRACK_GAP), ...arc, exit, { x: labelX, y: labelY }];
  });
}
