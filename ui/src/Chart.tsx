import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import type { Block } from "./api";
import { categoryColor } from "./categories";
import { mainCategory, toLanes, toMarks, watchingTime, type Mark, type Selection } from "./lanes";
import { formatDuration, formatTime, ticks, type Range } from "./time";
import { pan, zoom } from "./view";
import { groupShort, toVisits } from "./visits";

const SMALLEST_MARK_PX = 4;
const TICK_PX = 90;
const LANES_SHOWN = 12;
const ZOOM_STEP = 0.7;
const NAME_PX = 48;
const GROUP_FILLS = 3;

interface Props {
  blocks: Block[];
  day: Range;
  view: Range;
  selected: Selection | null;
  /** Puts every app and website in the same row. */
  isOneRow: boolean;
  onView: (view: Range) => void;
  onSelect: (selection: Selection | null) => void;
}

function place(range: Range, view: Range): CSSProperties {
  const percent = (time: number) =>
    ((Math.min(Math.max(time, view.start), view.end) - view.start) / (view.end - view.start)) * 100;
  const left = percent(range.start);
  return { left: `${String(left)}%`, width: `${String(percent(range.end) - left)}%` };
}

/** A mark with what it shows. */
interface NamedMark extends Mark {
  place: string | null;
  name: string;
  /** How many short visits it joins, if they were to more than one app. */
  switches: number;
}

function marksInOneRow(blocks: Block[], view: Range, smallest: number): NamedMark[] {
  const visits = toVisits(blocks).filter(({ start, end }) => end > view.start && start < view.end);
  return groupShort(visits, smallest).flatMap((group) => {
    const [first] = group;
    const last = group.at(-1);
    if (!first || !last) return [];
    if (group.length === 1) return [{ ...first, switches: 0 }];
    return [
      {
        start: first.start,
        end: last.end,
        blocks: group.flatMap((visit) => visit.blocks),
        place: null,
        name: `${String(group.length)} quick switches`,
        switches: group.length,
      },
    ];
  });
}

function describe(name: string, mark: Mark): string {
  const titles = new Set(mark.blocks.map((block) => block.window?.title));
  const title = titles.size === 1 ? mark.blocks[0]?.window?.title : `${String(titles.size)} titles`;
  const times = `${formatTime(mark.start)} to ${formatTime(mark.end)}`;
  const watching = watchingTime(mark.blocks) > 0 && "Watching";
  const label = mark.blocks[0]?.label;
  return [name, title, label, watching, times, formatDuration(mark.end - mark.start)]
    .filter(Boolean)
    .join("\n");
}

/** The timeline: the whole day on top, and zoomable rows of apps and websites. */
export function Chart(props: Props) {
  const { blocks, day, view, selected, isOneRow, onView, onSelect } = props;
  const plot = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; view: Range; moved: boolean } | null>(null);
  const [width, setWidth] = useState(1000);
  const [showAll, setShowAll] = useState(false);
  const [tip, setTip] = useState<{ text: string; x: number; y: number } | null>(null);
  const lanes = useMemo(() => toLanes(blocks), [blocks]);
  const perPixel = (view.end - view.start) / width;
  const times = ticks(view, Math.max(2, Math.floor(width / TICK_PX)));
  const shown = showAll ? lanes : lanes.slice(0, LANES_SHOWN);
  const smallest = perPixel * SMALLEST_MARK_PX;
  const rows: { key: string; marks: NamedMark[] }[] = isOneRow
    ? [{ key: "all", marks: marksInOneRow(blocks, view, smallest) }]
    : shown.map(({ place, name, blocks: own }) => ({
        key: place ?? "",
        marks: toMarks(own, view, smallest).map((mark) => ({ ...mark, place, name, switches: 0 })),
      }));

  useEffect(() => {
    const element = plot.current;
    if (!element) return;
    const observer = new ResizeObserver(() => {
      if (element.clientWidth > 0) setWidth(element.clientWidth);
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    const element = plot.current;
    if (!element) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      setTip(null);
      const sideways = event.shiftKey ? event.deltaY || event.deltaX : event.deltaX;
      if (event.shiftKey || Math.abs(sideways) > Math.abs(event.deltaY)) {
        onView(pan(view, sideways * perPixel, day));
        return;
      }
      const around = view.start + (event.clientX - element.getBoundingClientRect().left) * perPixel;
      onView(zoom(view, Math.exp(event.deltaY / 500), around, day));
    };
    element.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      element.removeEventListener("wheel", onWheel);
    };
  }, [view, day, perPixel, onView]);

  const onKey = (key: string) => {
    const middle = (view.start + view.end) / 2;
    const step = (view.end - view.start) / 5;
    if (key === "ArrowLeft") onView(pan(view, -step, day));
    if (key === "ArrowRight") onView(pan(view, step, day));
    if (key === "+") onView(zoom(view, ZOOM_STEP, middle, day));
    if (key === "-") onView(zoom(view, 1 / ZOOM_STEP, middle, day));
    if (key === "Escape") onSelect(null);
  };

  return (
    <section
      className="card"
      aria-label="Timeline"
      onKeyDown={(event) => {
        onKey(event.key);
      }}
    >
      <div className="toolbar">
        <span className="hint">Scroll to zoom, drag to move, click a block for details</span>
        <button
          aria-label="Zoom out"
          onClick={() => {
            onKey("-");
          }}
        >
          −
        </button>
        <button
          aria-label="Zoom in"
          onClick={() => {
            onKey("+");
          }}
        >
          +
        </button>
        <button
          onClick={() => {
            onView(day);
          }}
        >
          Whole day
        </button>
      </div>

      <div
        className={isOneRow ? "overview wide" : "overview"}
        title="The whole day. Click to move there."
        onClick={(event) => {
          const box = event.currentTarget.getBoundingClientRect();
          const time = day.start + ((event.clientX - box.left) / box.width) * (day.end - day.start);
          onView(pan(view, time - (view.start + view.end) / 2, day));
        }}
      >
        {toMarks(
          blocks.filter((block) => block.window),
          day,
          (day.end - day.start) / width,
        ).map((mark) => (
          <span key={mark.start} className="activity" style={place(mark, day)} />
        ))}
        <span className="window" style={place(view, day)} />
      </div>

      <div className={isOneRow ? "rows one" : "rows"}>
        {!isOneRow && (
          <div className="names">
            <div className="axis" />
            {shown.map((lane) => (
              <div
                key={lane.place ?? ""}
                className="name"
                title={lane.place ?? "Away from the keyboard"}
              >
                <span
                  className="swatch"
                  style={{ background: categoryColor(mainCategory(lane.blocks)) }}
                />
                {lane.name}
              </div>
            ))}
          </div>
        )}
        <div
          ref={plot}
          className="plot"
          onPointerDown={(event) => {
            if (event.button === 0) drag.current = { x: event.clientX, view, moved: false };
          }}
          onPointerMove={(event) => {
            const from = drag.current;
            if (!from || event.buttons === 0) return;
            const distance = event.clientX - from.x;
            if (!from.moved && Math.abs(distance) < 4) return;
            if (!from.moved) event.currentTarget.setPointerCapture(event.pointerId);
            from.moved = true;
            setTip(null);
            onView(pan(from.view, -distance * perPixel, day));
          }}
          onPointerLeave={() => {
            setTip(null);
          }}
        >
          <div className="axis">
            {times.map((time) => (
              <span
                key={time}
                className="tick"
                style={{ left: place({ start: time, end: time }, view).left }}
              >
                {formatTime(time)}
              </span>
            ))}
          </div>
          {times.map((time) => (
            <span
              key={time}
              className="grid"
              style={{ left: place({ start: time, end: time }, view).left }}
            />
          ))}
          {rows.map(({ key, marks }) => (
            <div key={key} className={isOneRow ? "lane single" : "lane"}>
              {marks.map((mark) => {
                const text = describe(mark.name, mark);
                const isSelected = selected?.start === mark.start && selected.place === mark.place;
                const color = categoryColor(mainCategory(mark.blocks));
                const looks = [
                  "mark",
                  mark.blocks.every((block) => block.watching) && "watching",
                  mark.switches > 0 && "many",
                  mark.blocks.every((block) => !block.window) && "still",
                ];
                const hasRoom = (mark.end - mark.start) / perPixel > NAME_PX;
                const style: CSSProperties & Record<"--color", string> = {
                  ...place(mark, view),
                  "--color": color,
                };
                return (
                  <button
                    key={mark.start}
                    className={looks.filter(Boolean).join(" ")}
                    aria-label={text.replaceAll("\n", ", ")}
                    aria-pressed={isSelected}
                    style={isOneRow ? style : { ...style, backgroundColor: color }}
                    onPointerMove={(event) => {
                      if (!drag.current?.moved || event.buttons === 0)
                        setTip({ text, x: event.clientX, y: event.clientY });
                    }}
                    onPointerLeave={() => {
                      setTip(null);
                    }}
                    onClick={() => {
                      if (!drag.current?.moved) {
                        if (mark.switches > 0) {
                          const factor =
                            (GROUP_FILLS * (mark.end - mark.start)) / (view.end - view.start);
                          onView(zoom(view, Math.min(factor, 1), (mark.start + mark.end) / 2, day));
                        } else {
                          const { place, start, end } = mark;
                          onSelect(isSelected ? null : { place, start, end });
                        }
                      }
                      drag.current = null;
                    }}
                  >
                    {isOneRow && hasRoom && mark.switches === 0 && mark.name}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>
      {!isOneRow && lanes.length > LANES_SHOWN && (
        <button
          className="more"
          onClick={() => {
            setShowAll(!showAll);
          }}
        >
          {showAll ? "Show fewer rows" : `Show all ${String(lanes.length)} rows`}
        </button>
      )}
      {tip && (
        <div
          className="tip"
          role="presentation"
          style={{ left: Math.min(tip.x + 14, window.innerWidth - 340), top: tip.y + 18 }}
        >
          {tip.text}
        </div>
      )}
    </section>
  );
}
