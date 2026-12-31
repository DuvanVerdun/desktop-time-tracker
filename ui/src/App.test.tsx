import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { Category, Totals, Block, Status } from "./api";
import { App } from "./App";
import { readCalendar } from "./calendar";
import { readTheme } from "./theme";
import { dayRange, HOUR, periodRange } from "./time";

const today = dayRange(Date.now()).start;
let blocks: Block[];
let categories: Category[];
let totals: Totals["places"];
let status: Status;
let calls: string[];
let before: number | null;
let bodies: string[];

function answer(path: string, options?: RequestInit): unknown {
  calls.push(`${options?.method ?? "GET"} ${path}`);
  if (typeof options?.body === "string") bodies.push(options.body);
  if (path.startsWith("/api/timeline")) return { blocks };
  if (path.startsWith("/api/totals"))
    return {
      places: totals,
      categories: [
        { id: 1, total: 3 * HOUR },
        { id: 0, total: HOUR },
      ],
      titles: [
        { app: "editor.exe", name: "Editor", website: "", title: "notes", total: 2 * HOUR },
        { app: "editor.exe", name: "Editor", website: "", title: "brief", total: 30_000 },
      ],
    };
  if (path.startsWith("/api/active-time")) return { total: before };
  if (path === "/api/import-activitywatch") return { imported: 1234 };
  if (path === "/api/paused") status = { ...status, paused: !status.paused };
  if (path === "/api/count-videos") status = { ...status, countVideos: !status.countVideos };
  if (path === "/api/entry-categories") return { previous: [{ entry: 5, category: null }] };
  if (path.startsWith("/api/search"))
    return {
      found: 60,
      totals: [HOUR, 2 * HOUR, 3 * HOUR, 40 * HOUR],
      results: [
        {
          window: blocks[0]?.window,
          label: "",
          total: HOUR,
          start: today + HOUR,
          end: today + 2 * HOUR,
        },
        { window: null, label: "Lunch", total: HOUR, start: today, end: today + HOUR },
      ],
    };
  if (path.startsWith("/api/backups"))
    return { names: ["2026-01-31", "before-restore"], problem: "" };
  if (path.startsWith("/api/categor")) return { categories };
  if (path === "/api/title-filters")
    status = { ...status, ...(JSON.parse(options?.body as string) as Partial<Status>) };
  if (path.startsWith("/api/excluded-apps/")) {
    const app = decodeURIComponent(path.split("/").at(-1) ?? "");
    status = { ...status, excludedApps: options?.method === "PUT" ? [app] : [] };
  }
  return status;
}

beforeEach(() => {
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  calls = [];
  before = null;
  bodies = [];
  window.location.hash = "";
  localStorage.clear();
  categories = [
    { id: 1, name: "Work", rules: [{ id: 9, kind: "app", value: "Editor" }] },
    { id: 2, name: "Fun", rules: [] },
  ];
  totals = [
    { app: "editor.exe", name: "Editor", website: "", total: 3 * HOUR },
    { app: "player.exe", name: "Player", website: "", total: HOUR },
  ];
  status = {
    paused: false,
    countVideos: true,
    excludedApps: [],
    titleFilters: [],
    addOnConnected: false,
    addOnFolder: "C:\\App\\extension",
  };
  blocks = [
    {
      start: today + HOUR,
      end: today + 2 * HOUR,
      window: { app: "editor.exe", name: "Editor", title: "notes", address: "", website: "" },
      watching: false,
      category: 1,
      categoryChosen: false,
      entry: 5,
      label: "",
    },
    {
      start: today + 2 * HOUR,
      end: today + 3 * HOUR,
      window: null,
      watching: false,
      category: 1,
      categoryChosen: false,
      entry: 5,
      label: "",
    },
    {
      start: today + 3 * HOUR,
      end: today + 5 * HOUR,
      window: { app: "player.exe", name: "Player", title: "film", address: "", website: "" },
      watching: true,
      category: 0,
      categoryChosen: false,
      entry: 6,
      label: "",
    },
  ];
  vi.stubGlobal("fetch", (path: string, options?: RequestInit) =>
    Promise.resolve(Response.json(answer(path, options))),
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function open(tab: string) {
  render(<App />);
  fireEvent.click(screen.getByRole("tab", { name: tab }));
}

async function openRows() {
  open("Timeline");
  fireEvent.click(await screen.findByRole("button", { name: "By app" }));
  fireEvent.click(screen.getByRole("button", { name: "Rows" }));
}

async function openSettings(section: string) {
  open("Settings");
  fireEvent.click(await screen.findByRole("button", { name: section }));
}

test("shows the time of each app", async () => {
  render(<App />);
  const row = await screen.findByRole("row", { name: /Editor/ });
  expect(row.textContent).toBe("Editor3h 0m75%");
  expect(screen.getByLabelText("Total active time").textContent).toBe("4h 0m");
  expect(screen.getByRole("region", { name: "Totals" }).textContent).toContain("Work75%");
});

test("shows the first apps and the rest as Other", async () => {
  totals = Array.from({ length: 9 }, (_, index) => ({
    app: `${String(index)}.exe`,
    name: `App ${String(index)}`,
    website: "",
    total: HOUR,
  }));
  render(<App />);
  const table = await screen.findByRole("table", { name: "Apps" });
  const rows = () => within(table).getAllByRole("row");
  expect(rows()).toHaveLength(8);
  expect(rows().at(-1)?.textContent).toBe("Other2h 0m22%");

  fireEvent.click(screen.getByRole("button", { name: "Show all 9" }));
  expect(rows()).toHaveLength(9);
});

test("shows the totals of a week, a month and a year", async () => {
  render(<App />);
  for (const period of ["week", "month", "year"] as const) {
    fireEvent.click(screen.getByRole("button", { name: new RegExp(`^${period}$`, "i") }));
    const { start, end } = periodRange(today, period);
    await waitFor(() => {
      expect(calls).toContain(`GET /api/totals?from=${String(start)}&to=${String(end)}`);
    });
  }
});

test("lists the most used titles of a minute or more", async () => {
  render(<App />);
  fireEvent.click(await screen.findByRole("button", { name: "Titles" }));
  const table = await screen.findByRole("table", { name: "Titles" });
  expect(
    within(table)
      .getAllByRole("row")
      .map((row) => row.textContent),
  ).toEqual(["notes2h 0m50%"]);
});

test("lists websites apart from apps", async () => {
  totals = [
    ...totals,
    { app: "browser.exe", name: "Browser", website: "news.example.com", total: 2 * HOUR },
  ];
  render(<App />);
  expect((await screen.findByRole("row", { name: /Browser/ })).textContent).toContain("2h 0m");
  fireEvent.click(screen.getByRole("button", { name: "Websites" }));
  const table = screen.getByRole("table", { name: "Websites" });
  expect(
    within(table)
      .getAllByRole("row")
      .map((row) => row.textContent),
  ).toEqual(["news.example.com2h 0m33%"]);
});

test("pointing at a category fades the others in every picture", async () => {
  render(<App />);
  const pattern = await screen.findByRole("region", { name: "Through the day" });
  const [work, other] = [...pattern.querySelectorAll(".pattern-row")];
  if (!work || !other) throw new Error("There are no rows.");
  fireEvent.pointerEnter(work);
  expect(work.className).not.toContain("faded");
  expect(other.className).toContain("faded");
  expect(document.querySelectorAll('.slice[opacity="0.3"]')).toHaveLength(1);
});

test("compares with the period before", async () => {
  before = 3 * HOUR;
  render(<App />);
  const more = await screen.findByText("more than yesterday at this time");
  expect(more.parentElement?.textContent).toContain("↑ 1h 0m");

  before = 5 * HOUR;
  fireEvent.click(screen.getByRole("button", { name: "Previous day" }));
  const less = await screen.findByText("less than the day before");
  expect(less.parentElement?.textContent).toContain("↓ 1h 0m");
  const { start, end } = dayRange(today, -2);
  expect(calls).toContain(`GET /api/active-time?from=${String(start)}&to=${String(end)}`);
});

test("compares nothing if the period before was not tracked", async () => {
  render(<App />);
  await waitFor(() => {
    expect(calls.some((call) => call.includes("active-time"))).toBe(true);
  });
  await screen.findByLabelText("Total active time");
  expect(screen.queryByText(/ than |^Same$/)).toBeNull();
});

test("remembers the chosen theme", () => {
  open("Settings");
  return screen.findByRole("radio", { name: "Light" }).then((light) => {
    fireEvent.click(light);
    expect(document.documentElement.style.colorScheme).toBe("light");
    expect(readTheme()).toBe("light");
  });
});

test("imports from ActivityWatch", async () => {
  await openSettings("Data");
  fireEvent.click(await screen.findByRole("button", { name: "Import" }));
  await screen.findByText("Done. 1,234 entries were added.");
  expect(calls).toContain("POST /api/import-activitywatch");
});

test("shows a block's details after a click", async () => {
  await openRows();
  fireEvent.click(await screen.findByRole("button", { name: /^Editor, notes, 01:00 to 02:00/ }));

  const details = screen.getByRole("region", { name: "Details" });
  expect(details.textContent).toContain("notes");
  expect(details.textContent).toContain("Work");
  expect(details.textContent).toContain("1h 0m");
});

test("shows a day as sessions, starting with the longest", async () => {
  open("Timeline");
  const day = await screen.findByRole("region", { name: "Sessions" });
  expect(
    within(day)
      .getAllByRole("button")
      .map((card) => card.textContent),
  ).toEqual(["EditorWork1h 0m", "Away1h 0m", "PlayerOther2h 0m"]);
  const details = screen.getByRole("complementary", { name: "Session" });
  expect(details.textContent).toContain("03:00 – 05:00");

  fireEvent.click(within(day).getByRole("button", { name: /^Away/ }));
  expect(details.textContent).toContain("02:00 – 03:00");
  expect(within(details).getByRole("textbox", { name: "What you did" })).toBeTruthy();
});

test("lists the apps in order, with short visits in a group that opens", async () => {
  const [work] = blocks;
  if (!work?.window) throw new Error("There is no work.");
  const { window } = work;
  const short = ["Chat", "Mail"].map((name, index) => ({
    ...work,
    window: { ...window, app: name, name, title: "" },
    start: work.end + index * 60_000,
    end: work.end + (index + 1) * 60_000,
  }));
  blocks = [work, ...short];
  open("Timeline");
  fireEvent.click(await screen.findByRole("button", { name: "By app" }));
  const list = screen.getByRole("region", { name: "Apps in order" });
  const lines = () =>
    within(list)
      .getAllByRole("button")
      .map((line) => line.textContent);
  expect(lines()).toEqual(["01:00Editornotes1h 0m", "02:002 quick switchesChat, Mail2m 0s"]);

  fireEvent.click(within(list).getByRole("button", { name: /quick switches/ }));
  expect(lines().slice(2)).toEqual(["02:00Chat1m 0s", "02:01Mail1m 0s"]);
  fireEvent.click(within(list).getByRole("button", { name: /02:01.*Mail/ }));
  expect(screen.getByRole("region", { name: "Details" }).textContent).toContain("02:01:00");
});

test("shows every app in one row", async () => {
  open("Timeline");
  fireEvent.click(await screen.findByRole("button", { name: "By app" }));
  fireEvent.click(screen.getByRole("button", { name: "One row" }));
  fireEvent.click(screen.getByRole("button", { name: /^Player/ }));
  expect(screen.getByRole("region", { name: "Details" }).textContent).toContain("Player");
});

test("switches between light and dark", () => {
  localStorage.setItem("theme", "light");
  render(<App />);
  fireEvent.click(screen.getByRole("button", { name: "Use the dark theme" }));
  expect(readTheme()).toBe("dark");
  expect(screen.getByRole("button", { name: "Use the light theme" })).toBeTruthy();
});

test("stops tracking an app and tracks it again", async () => {
  await openRows();
  fireEvent.click(await screen.findByRole("button", { name: /^Editor/ }));
  fireEvent.click(screen.getByRole("button", { name: "Stop tracking this app" }));

  await screen.findByRole("button", { name: "Not tracked anymore" });
  expect(calls).toContain("PUT /api/excluded-apps/editor.exe");

  fireEvent.click(screen.getByRole("tab", { name: "Settings" }));
  fireEvent.click(screen.getByRole("button", { name: "Privacy" }));
  fireEvent.click(screen.getByRole("button", { name: "Remove editor.exe" }));
  await waitFor(() => {
    expect(screen.queryByText("editor.exe")).toBeNull();
  });
});

test("shows time spent watching", async () => {
  await openRows();
  fireEvent.click(await screen.findByRole("button", { name: /^Player, film, Watching, 03:00/ }));
  expect(screen.getByRole("region", { name: "Details" }).textContent).toContain("Watching 2h 0m");
});

test("stops counting videos as watching", async () => {
  await openSettings("Tracking");
  const box = await screen.findByRole<HTMLInputElement>("checkbox", { name: /Count videos/ });
  expect(box.checked).toBe(true);
  fireEvent.click(box);

  await waitFor(() => {
    expect(box.checked).toBe(false);
  });
  expect(calls).toContain("PUT /api/count-videos");
});

test("adds and removes a title filter", async () => {
  await openSettings("Privacy");
  const field = await screen.findByRole("textbox", { name: "Word to filter" });
  fireEvent.change(field, { target: { value: " bank " } });
  fireEvent.submit(field);
  fireEvent.click(await screen.findByRole("button", { name: "Remove bank" }));

  await waitFor(() => {
    expect(screen.queryByText("bank")).toBeNull();
  });
});

test("stops tracking a website by filtering its address", async () => {
  blocks = [
    {
      start: today,
      end: today + HOUR,
      window: {
        app: "chrome.exe",
        name: "Chrome",
        title: "News",
        address: "https://news.com/a",
        website: "news.com",
      },
      watching: false,
      category: 1,
      categoryChosen: false,
      entry: 5,
      label: "",
    },
  ];
  await openRows();
  fireEvent.click(await screen.findByRole("button", { name: /^news.com, News/ }));
  fireEvent.click(screen.getByRole("button", { name: "Stop tracking this website" }));
  await screen.findByRole("button", { name: "Not tracked anymore" });
  expect(status.titleFilters).toEqual(["news.com"]);
});

test("explains how to install the add-on until it works", async () => {
  await openSettings("Tracking");
  await screen.findByText("C:\\App\\extension");
  cleanup();
  status = { ...status, addOnConnected: true };
  await openSettings("Tracking");
  await screen.findByText(/The Chrome add-on is working/);
});

test("puts apps under a minute in Other, and hides Other under a minute", async () => {
  const place = { website: "", app: "a.exe" };
  totals = [
    { ...place, name: "Long", total: HOUR },
    { ...place, app: "b.exe", name: "Short", total: 40_000 },
    { ...place, app: "c.exe", name: "Shorter", total: 30_000 },
  ];
  const { unmount } = render(<App />);
  const table = await screen.findByRole("table", { name: "Apps" });
  expect(
    within(table)
      .getAllByRole("row")
      .map((row) => row.textContent),
  ).toEqual(["Long1h 0m98%", "Other1m 10s2%"]);
  unmount();

  totals = totals.slice(0, 2);
  render(<App />);
  const shorter = await screen.findByRole("table", { name: "Apps" });
  expect(within(shorter).getAllByRole("row")).toHaveLength(1);
});

test("shows the time of each category", async () => {
  render(<App />);
  const pattern = await screen.findByRole("region", { name: "Through the day" });
  expect(pattern.textContent).toContain("Work3h 0m");
});

test("shows what belongs to a category and changes it", async () => {
  vi.stubGlobal("confirm", () => true);
  await openSettings("Categories");
  const row = await screen.findByRole("button", { name: "Work" });
  expect(screen.queryByText("Editor")).toBeNull();
  fireEvent.click(row);

  const work = within(screen.getByRole("group", { name: "Work" }));
  const box = work.getByRole("combobox", { name: "App, site or word" });
  fireEvent.change(box, { target: { value: " example.com " } });
  fireEvent.submit(box);
  fireEvent.click(work.getByRole("button", { name: "Remove Editor" }));
  const name = work.getByRole("textbox", { name: "Name" });
  fireEvent.blur(name, { target: { value: "Job" } });
  fireEvent.click(work.getByRole("button", { name: "Delete category" }));
  const added = screen.getByRole("textbox", { name: "New category" });
  fireEvent.change(added, { target: { value: "Sport" } });
  fireEvent.submit(added);

  await waitFor(() => {
    expect(calls).toEqual(
      expect.arrayContaining([
        "PUT /api/categories/1",
        "POST /api/categories/1/rules",
        "DELETE /api/category-rules/9",
        "DELETE /api/categories/1",
        "POST /api/categories",
      ]),
    );
  });
  expect(bodies).toContain(JSON.stringify({ value: "example.com" }));
});

test("changes when days and weeks start", async () => {
  open("Settings");
  fireEvent.change(await screen.findByRole("combobox", { name: "Day starts at" }), {
    target: { value: "4" },
  });
  fireEvent.change(screen.getByRole("combobox", { name: "Week starts on" }), {
    target: { value: "sunday" },
  });
  fireEvent.click(screen.getByRole("tab", { name: "Overview" }));
  fireEvent.click(screen.getByRole("button", { name: "Week" }));

  const calendar = { dayStart: 4, weekStart: "sunday" } as const;
  expect(readCalendar()).toEqual(calendar);
  const { start, end } = periodRange(Date.now(), "week", 0, calendar);
  await waitFor(() => {
    expect(calls).toContain(`GET /api/totals?from=${String(start)}&to=${String(end)}`);
  });
});

test("remembers the open section in the address", async () => {
  window.location.hash = "#settings/privacy";
  render(<App />);
  await screen.findByRole("textbox", { name: "Word to filter" });
  fireEvent.click(screen.getByRole("button", { name: "Data" }));
  expect(window.location.hash).toBe("#settings/data");
});

test("changes the category of a block and undoes it", async () => {
  await openRows();
  fireEvent.click(await screen.findByRole("button", { name: /^Editor/ }));
  fireEvent.change(screen.getByRole("combobox", { name: "Category" }), { target: { value: "2" } });
  fireEvent.click(await screen.findByRole("button", { name: "Undo" }));

  await waitFor(() => {
    expect(screen.queryByRole("button", { name: "Undo" })).toBeNull();
  });
  expect(bodies).toEqual([
    JSON.stringify({ choices: [{ entry: 5, category: 2 }] }),
    JSON.stringify({ choices: [{ entry: 5, category: null }] }),
  ]);
});

test("labels time away and undoes it", async () => {
  await openRows();
  fireEvent.click(await screen.findByRole("button", { name: /^Away/ }));
  const field = screen.getByRole("textbox", { name: "What you did" });
  fireEvent.change(field, { target: { value: "Lunch" } });
  fireEvent.submit(field);
  fireEvent.click(await screen.findByRole("button", { name: "Undo" }));

  await waitFor(() => {
    expect(bodies).toEqual([JSON.stringify({ label: "Lunch" }), JSON.stringify({ label: "" })]);
  });
});

test("deletes time only after asking", async () => {
  const confirm = vi.fn(() => false);
  vi.stubGlobal("confirm", confirm);
  await openRows();
  fireEvent.click(await screen.findByRole("button", { name: /^Editor/ }));
  const to = screen.getByLabelText("to");
  fireEvent.change(to, { target: { value: "01:30:00" } });
  fireEvent.submit(to);
  expect(confirm).toHaveBeenCalledOnce();
  expect(calls.some((call) => call.startsWith("DELETE"))).toBe(false);

  confirm.mockReturnValue(true);
  fireEvent.submit(to);
  expect(calls).toContain(
    `DELETE /api/entries?from=${String(today + HOUR)}&to=${String(today + 1.5 * HOUR)}`,
  );
});

test("searches and opens a result in the timeline", async () => {
  render(<App />);
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "note" } });
  await screen.findByRole("button", { name: /Lunch/ });
  const starts = (["day", "week", "month"] as const).map((name) => periodRange(today, name).start);
  const since = [...starts, 0].map((start) => `&since=${String(start)}`).join("");
  expect(calls).toContain(`GET /api/search?words=note${since}`);
  expect(screen.getByRole("region", { name: "Search results" }).textContent).toContain(
    "Today1h 0mThis week2h 0mThis month3h 0mAll time40h 0m",
  );
  expect(screen.getByRole("region", { name: "Search results" }).textContent).toContain("58 older");

  fireEvent.click(screen.getByRole("button", { name: /notes/ }));
  const details = await screen.findByRole("region", { name: "Details" });
  expect(details.textContent).toContain("Editor");
});

test("restores a backup only after asking", async () => {
  const confirm = vi.fn(() => false);
  vi.stubGlobal("confirm", confirm);
  await openSettings("Data");
  const list = await screen.findByRole("combobox", { name: "Backup" });
  expect(list.textContent).toMatch(/^Saturday, January 31(, 2026)?Before the last restore$/);
  fireEvent.click(screen.getByRole("button", { name: "Restore" }));
  expect(confirm).toHaveBeenCalledOnce();
  expect(calls).not.toContain("POST /api/backups/2026-01-31/restore");

  confirm.mockReturnValue(true);
  fireEvent.click(screen.getByRole("button", { name: "Restore" }));
  expect(calls).toContain("POST /api/backups/2026-01-31/restore");
});

test("pauses in Settings, and reminds of it on every tab until resumed", async () => {
  open("Settings");
  fireEvent.click(await screen.findByRole("button", { name: /Pause tracking/ }));

  for (const tab of ["Overview", "Timeline", "Settings"]) {
    fireEvent.click(screen.getByRole("tab", { name: tab }));
    expect(await screen.findByRole("button", { name: "Resume" })).toBeTruthy();
  }
  fireEvent.click(screen.getByRole("button", { name: "Resume" }));
  await waitFor(() => {
    expect(screen.queryByRole("button", { name: "Resume" })).toBeNull();
  });
  expect(bodies).toEqual([JSON.stringify({ paused: true }), JSON.stringify({ paused: false })]);
});

test("names the button that goes back to now after the period", async () => {
  render(<App />);
  expect(await screen.findByRole("button", { name: "Today" })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Week" }));
  expect(screen.getByRole("button", { name: "This week" })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Month" }));
  expect(screen.getByRole("button", { name: "This month" })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Year" }));
  expect(screen.getByRole("button", { name: "This year" })).toBeTruthy();
});

test("goes to the previous day", async () => {
  open("Timeline");
  await screen.findByRole("button", { name: /^Editor/ });
  blocks = [];
  fireEvent.click(screen.getByRole("button", { name: "Previous day" }));

  await screen.findByText("Nothing was recorded on this day.");
  expect(calls).toContain(
    `GET /api/timeline?from=${String(dayRange(today, -1).start)}&to=${String(today)}`,
  );
});

test("says when the tracker is not running", async () => {
  vi.stubGlobal("fetch", () => Promise.reject(new TypeError("Failed to fetch")));
  render(<App />);
  expect((await screen.findByRole("alert")).textContent).toContain("Is it running?");
});
