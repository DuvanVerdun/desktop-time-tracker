import { formatDuration } from "./time";

/** One bar and its label. */
export interface Bar {
  key: string;
  name: string;
  color: string;
  total: number;
}

interface Props {
  title: string;
  bars: Bar[];
  /** Leaves more room for long names. */
  hasLongNames?: boolean;
  /** The time that counts as 100%. */
  whole: number;
}

/** Writes a part of a whole like `12%`. */
export function formatShare(share: number): string {
  return share < 0.01 ? "<1%" : `${String(Math.round(share * 100))}%`;
}

/** Durations drawn as horizontal bars, with their share of the whole. */
export function Bars({ title, bars, whole, hasLongNames = false }: Props) {
  const longest = Math.max(...bars.map(({ total }) => total));
  return (
    <table className={hasLongNames ? "bars long" : "bars"}>
      <caption>{title}</caption>
      <tbody>
        {bars.map(({ key, name, color, total }) => (
          <tr key={key}>
            <th scope="row" title={name}>
              <span className="swatch" style={{ background: color }} />
              {name}
            </th>
            <td className="bar-cell">
              <span
                className="bar"
                style={{ width: `${String((total / longest) * 100)}%`, background: color }}
              />
            </td>
            <td className="number">{formatDuration(total)}</td>
            <td className="number when">{formatShare(total / whole)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
