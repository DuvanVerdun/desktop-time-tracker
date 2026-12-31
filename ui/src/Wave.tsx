import { useMemo, useState } from "react";
import type { Block, Category } from "./api";
import { categoryColor, categoryName } from "./categories";
import { partName } from "./facts";
import type { Part } from "./parts";
import { mainPlaces, type Session } from "./sessions";
import { formatDuration, formatTime, HOUR, MINUTE, type Range } from "./time";
import { busyHours, toWave } from "./waveBars";
import { WaveNote } from "./WaveNote";

const HOURS_BETWEEN_TIMES = 2;
const PLACES_NAMED = 3;
const SHORTEST_NAMED_AWAY = 30 * MINUTE;

interface Props {
  /** One day, or the days of a week. */
  days: Part[];
  blocks: Block[];
  categories: Category[];
  /** The category to show brighter than the others. */
  spotlight: number | null;
  /** Null when a day is already shown. */
  onDay: ((day: Range) => void) | null;
  onBlock: (block: Block) => void;
}

/** Each day as a sound wave. Tall parts are long stretches, low ones are quick switches. */
export function Wave({ days, blocks, categories, spotlight, onDay, onBlock }: Props) {
  const [pointed, setPointed] = useState<Session | null>(null);
  const hours = useMemo(() => busyHours(blocks, days), [blocks, days]);
  const waves = useMemo(
    () =>
      days.map((day) => ({
        day,
        bars: toWave(
          blocks.filter(({ start }) => start >= day.start && start < day.end),
          { start: day.start + hours.start, end: day.start + hours.end },
        ),
      })),
    [blocks, days, hours],
  );
  const position = (time: number) => (time - hours.start) / (hours.end - hours.start);
  const isWeek = onDay !== null;
  const count = Math.ceil((hours.end - hours.start) / HOUR / HOURS_BETWEEN_TIMES);
  return (
    <section
      className={isWeek ? "card active-time waves week" : "card active-time waves"}
      aria-label="When you were active"
    >
      <header>
        <h2>Active time</h2>
      </header>
      {waves.map(({ day, bars }) => (
        <div key={day.start} className="wave-row">
          {isWeek && (
            <button
              className="wave-day"
              onClick={() => {
                onDay(day);
              }}
            >
              {partName(day, "week")}
            </button>
          )}
          <div className="wave">
            {bars.map(({ start, run, height }) => (
              <span
                key={start}
                className={run ? "wave-bar" : "wave-bar still"}
                style={{
                  height: run ? `${String(height * 100)}%` : undefined,
                  background: run ? categoryColor(run.category) : undefined,
                  opacity:
                    run === null ||
                    (pointed
                      ? pointed.start === run.start
                      : spotlight === null || spotlight === run.category)
                      ? 1
                      : 0.22,
                }}
                onPointerEnter={() => {
                  setPointed(run);
                }}
                onPointerLeave={() => {
                  setPointed(null);
                }}
                onClick={() => {
                  const [block] = run?.blocks ?? [];
                  if (isWeek) onDay(day);
                  else if (run && block) onBlock({ ...block, start: run.start, end: run.end });
                }}
              />
            ))}
            {!isWeek &&
              blocks
                .filter(({ label, start, end }) => label && end - start >= SHORTEST_NAMED_AWAY)
                .map(({ label, start, end }) => (
                  <em
                    key={start}
                    style={{
                      left: `${String(position((start + end) / 2 - day.start) * 100)}%`,
                    }}
                  >
                    {label}
                  </em>
                ))}
          </div>
          {isWeek && (
            <span className="number">{day.total > 0 ? formatDuration(day.total) : "–"}</span>
          )}
        </div>
      ))}
      <div className="wave-row">
        {isWeek && <span />}
        <div className="wave-times">
          {Array.from({ length: count }, (_, index) => {
            const time = hours.start + index * HOURS_BETWEEN_TIMES * HOUR;
            return (
              <span key={time} style={{ left: `${String(position(time) * 100)}%` }}>
                {formatTime((days[0]?.start ?? 0) + time)}
              </span>
            );
          })}
        </div>
        {isWeek && <span />}
      </div>
      {pointed ? (
        <WaveNote
          category={pointed.category ?? 0}
          name={categoryName(categories, pointed.category ?? 0)}
          total={pointed.end - pointed.start}
          when={`${formatTime(pointed.start)} – ${formatTime(pointed.end)}`}
          places={mainPlaces(pointed.blocks, PLACES_NAMED).join(", ")}
        />
      ) : (
        <p className="when">Taller means longer without switching. The thin line is time away.</p>
      )}
    </section>
  );
}
