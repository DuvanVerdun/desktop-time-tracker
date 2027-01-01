import { categoryColor } from "../model/categories";

/** A small square with the color of a category. Null is time away. */
export function Swatch({ category }: { category: number | null }) {
  return <span className="swatch" style={{ background: categoryColor(category) }} />;
}
