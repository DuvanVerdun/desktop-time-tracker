import { categoryColor } from "./categories";
import { formatDuration } from "./time";

interface Props {
  category: number;
  name: string;
  total: number;
  when: string;
  /** The apps and websites used, if there is room for them. */
  places?: string;
}

/** What the pointed part of a wave was. Each fact keeps its column, so the eye knows where to look. */
export function WaveNote({ category, name, total, when, places }: Props) {
  return (
    <p className="wave-note">
      <strong>
        <span className="swatch" style={{ background: categoryColor(category) }} />
        {name}
      </strong>
      <strong>{formatDuration(total)}</strong>
      <span>{when}</span>
      <span>{places}</span>
    </p>
  );
}
