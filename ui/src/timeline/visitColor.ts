import type { CSSProperties } from "react";
import { categoryColor } from "../model/categories";
import { mainCategory } from "../model/lanes";
import type { Visit } from "./visits";

/** Gives the color of a visit to the styles, as `--color`. */
export function visitColor(visit: Visit): CSSProperties & Record<"--color", string> {
  return { "--color": categoryColor(mainCategory(visit.blocks)) };
}
