const KEY = "calendar";

/** When days and weeks start for the user. */
export interface Calendar {
  /** The local hour when a day starts. */
  dayStart: number;
  weekStart: "monday" | "sunday";
}

/** Days from midnight to midnight, and weeks from Monday. */
export const DEFAULT_CALENDAR: Calendar = { dayStart: 0, weekStart: "monday" };

/** Hours that a day can start at. */
export const DAY_STARTS = [0, 1, 2, 3, 4, 5, 6];

/** Returns the calendar the user chose. */
export function readCalendar(): Calendar {
  const [hour, weekStart] = (localStorage.getItem(KEY) ?? "").split(" ");
  return {
    dayStart: DAY_STARTS.find((start) => String(start) === hour) ?? DEFAULT_CALENDAR.dayStart,
    weekStart: weekStart === "sunday" ? "sunday" : "monday",
  };
}

/** Remembers the calendar in this browser. */
export function saveCalendar({ dayStart, weekStart }: Calendar): void {
  localStorage.setItem(KEY, `${String(dayStart)} ${weekStart}`);
}
