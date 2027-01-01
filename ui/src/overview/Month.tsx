import { useState } from "react";
import type { Category } from "../api";
import type { Calendar } from "../model/calendar";
import { categoryName } from "../model/categories";
import type { Range } from "../model/time";
import { Choice } from "../shared/Choice";
import { DayFacts } from "./DayFacts";
import { partName } from "./facts";
import { MonthCalendar } from "./MonthCalendar";
import { MonthWave } from "./MonthWave";
import { longestFirst, type Part } from "./parts";
import { Rows } from "./Rows";
import { WaveNote } from "./WaveNote";
import { toWeeks } from "./weeks";

const LOOKS = ["Calendar", "Wave", "Weeks"] as const;

interface Props {
  days: Part[];
  calendar: Calendar;
  categories: Category[];
  /** The category to show brighter than the others. */
  spotlight: number | null;
  /** Shows a day or a week closer. */
  onPart: (part: Range) => void;
}

/** A month in three looks that can be compared. */
export function Month(props: Props) {
  const { days, calendar, categories, spotlight, onPart } = props;
  const [look, setLook] = useState<(typeof LOOKS)[number]>("Calendar");
  const [pointed, setPointed] = useState<Part | null>(null);
  const [busiest] = longestFirst(days);
  const shown = pointed ?? busiest;
  const point = (day: Part | null) => {
    setPointed(day && day.total > 0 ? day : null);
  };
  return (
    <section
      className={look === "Wave" ? "card active-time waves month" : "card active-time month"}
      aria-label="When you were active"
    >
      <header>
        <h2>Active time</h2>{" "}
        <Choice label="Look" options={LOOKS} chosen={look} onChoose={setLook} />
      </header>{" "}
      {look === "Wave" && (
        <>
          <MonthWave days={days} spotlight={spotlight} onPoint={point} onDay={onPart} />
          {pointed ? (
            <DayNote day={pointed} categories={categories} />
          ) : (
            <p className="when">Each bar is a day. Taller means more time.</p>
          )}
        </>
      )}
      {look === "Calendar" && (
        <div className="month-pair">
          <MonthCalendar days={days} calendar={calendar} onPoint={point} onDay={onPart} />
          {shown && <DayFacts day={shown} categories={categories} isBusiest={!pointed} />}
        </div>
      )}
      {look === "Weeks" && (
        <Rows
          parts={toWeeks(days, calendar)}
          nameOf={weekName}
          spotlight={spotlight}
          onPart={onPart}
        />
      )}
    </section>
  );
}

function DayNote({ day, categories }: { day: Part; categories: Category[] }) {
  const [main] = longestFirst(day.categories);
  const category = main?.id ?? 0;
  return (
    <WaveNote
      category={category}
      name={`Mostly ${categoryName(categories, category)}`}
      total={day.total}
      when={partName(day, "month")}
    />
  );
}

function weekName({ start, end }: Range): string {
  const first = new Date(start);
  const month = first.toLocaleString("en-US", { month: "short" });
  return `${month} ${String(first.getDate())} – ${String(new Date(end - 1).getDate())}`;
}
