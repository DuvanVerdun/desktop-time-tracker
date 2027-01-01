import type { Category, RuleKind, Window } from "../api";
import { OTHER } from "../model/categories";

/** Finds the category of a window like the tracker does: by title, then website, then app. */
export function findCategory(
  categories: Category[],
  { app, name, website, title }: Window,
): number {
  const matches = (test: (value: string) => boolean, ofKind: RuleKind) =>
    categories
      .flatMap(({ id, rules }) => rules.map(({ kind, value }) => ({ id, kind, value })))
      .filter(({ kind, value }) => kind === ofKind && test(value.toLowerCase()))
      .sort((a, b) => b.value.length - a.value.length);
  const [best] = [
    ...matches((value) => title.toLowerCase().includes(value), "title"),
    ...matches((value) => website === value || website.endsWith(`.${value}`), "website"),
    ...matches((value) => [app.toLowerCase(), name.toLowerCase()].includes(value), "app"),
  ];
  return best?.id ?? OTHER;
}
