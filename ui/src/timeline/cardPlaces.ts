import type { Range } from "../model/time";

/**
 * Returns where to draw each card so that none covers the next. A very short one is drawn longer
 * to fit its name, and the next one starts after it.
 */
export function placeCards(cards: Range[], shortest: number): Range[] {
  const places: Range[] = [];
  for (const card of cards) {
    const start = Math.max(card.start, places.at(-1)?.end ?? card.start);
    places.push({ start, end: Math.max(card.end, start + shortest) });
  }
  return places;
}
