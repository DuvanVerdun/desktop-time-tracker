/** Adds up some numbers. */
export function sum(values: number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

/** Adds up a number of each item, per group. */
export function sumBy<Item, Group>(
  items: Item[],
  groupOf: (item: Item) => Group,
  valueOf: (item: Item) => number,
): Map<Group, number> {
  const sums = new Map<Group, number>();
  for (const item of items) {
    const group = groupOf(item);
    sums.set(group, (sums.get(group) ?? 0) + valueOf(item));
  }
  return sums;
}

/** Returns the group with the biggest sum, or null if there are no groups. */
export function biggest<Group>(sums: Map<Group, number>): Group | null {
  const [first] = [...sums].sort(([, a], [, b]) => b - a);
  return first ? first[0] : null;
}
