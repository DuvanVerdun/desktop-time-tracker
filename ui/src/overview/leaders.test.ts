import { expect, test } from "vitest";
import { pointAt, spread } from "./arcs";
import { leadersOf } from "./leaders";

const ROOM = { radius: 124, labelX: 140 };

type Line = ReturnType<typeof leadersOf>[number];

function linesFor(turns: number[]): Line[] {
  const places = spread(
    turns.map((turn) => pointAt(turn, ROOM.radius).y),
    40,
    142,
  );
  return leadersOf(
    turns.map((turn, index) => ({ turn, labelY: places[index] ?? 0 })),
    ROOM,
  );
}

function piecesOf(line: Line) {
  return line.slice(1).map((to, index) => ({ from: line[index] ?? to, to }));
}

function cross(one: Line, other: Line): boolean {
  return piecesOf(one).some((a) =>
    piecesOf(other).some((b) => {
      const side = (piece: typeof a, { x, y }: typeof a.from) =>
        Math.sign(
          (piece.to.x - piece.from.x) * (y - piece.from.y) -
            (piece.to.y - piece.from.y) * (x - piece.from.x),
        );
      return side(a, b.from) !== side(a, b.to) && side(b, a.from) !== side(b, a.to);
    }),
  );
}

function crossings(lines: Line[]): number {
  return lines.flatMap((one, index) => lines.slice(index + 1).filter((other) => cross(one, other)))
    .length;
}

test.each([
  ["tiny slices at the top", [0.004, 0.012, 0.035, 0.085, 0.165]],
  ["tiny slices at the bottom", [0.33, 0.41, 0.46, 0.488, 0.496]],
  ["tiny slices in the middle", [0.23, 0.24, 0.25, 0.26, 0.27]],
  ["tiny slices at both ends", [0.005, 0.015, 0.03, 0.47, 0.485, 0.495]],
  ["a line that leaves just before the next slice", [0.001, 0.056, 0.1]],
  ["small slices above the last label", [0.049, 0.283, 0.429, 0.443, 0.447]],
  ["seven tiny slices", [0.002, 0.006, 0.01, 0.014, 0.018, 0.022, 0.026]],
])("lines never cross: %s", (_, turns) => {
  expect(crossings(linesFor(turns))).toBe(0);
});

test("lines go from the ring to the labels without entering the ring", () => {
  for (const line of linesFor([0.004, 0.012, 0.035, 0.085, 0.165])) {
    expect(line.at(-1)?.x).toBe(ROOM.labelX);
    for (const { x, y } of line) expect(Math.hypot(x, y)).toBeGreaterThan(119);
  }
});
