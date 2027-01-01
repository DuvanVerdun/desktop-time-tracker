import { formatDuration } from "../model/time";
import { Swatch } from "../shared/Swatch";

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
        <Swatch category={category} />
        {name}
      </strong>
      <strong>{formatDuration(total)}</strong>
      <span>{when}</span>
      <span>{places}</span>
    </p>
  );
}
