import type { Range } from "../model/time";

/** Receives the time that the user points at, or null when they stop. */
export type OnPoint = (range: Range | null) => void;

/** Listens to the mouse over the part of the page that shows a time. */
export function onPointer(range: Range, onPoint: OnPoint) {
  return {
    onPointerEnter: () => {
      onPoint(range);
    },
    onPointerLeave: () => {
      onPoint(null);
    },
  };
}

/** Listens to the mouse and the keyboard focus on a button that shows a time. */
export function onPointerOrFocus(range: Range, onPoint: OnPoint) {
  return {
    ...onPointer(range, onPoint),
    onFocus: () => {
      onPoint(range);
    },
    onBlur: () => {
      onPoint(null);
    },
  };
}

/** Tells if one range is completely inside another. */
export function covers(range: Range | null, { start, end }: Range): boolean {
  return range !== null && range.start <= start && end <= range.end;
}
