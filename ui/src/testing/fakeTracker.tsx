import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, vi } from "vitest";
import type { Block, Category, Found, Status, Totals } from "../api";
import { App } from "../App";
import { dayRange, HOUR } from "../model/time";

/** The start of the current day. */
export const today = dayRange(Date.now()).start;

/** What the invented tracker of a test answers, and what the page asked it for. */
interface FakeTracker {
  blocks: Block[];
  categories: Category[];
  totals: Totals["places"];
  status: Status;
  /** The active time of the period before, or null if it was not tracked. */
  before: number | null;
  /** The requests, such as `GET /api/status`. */
  calls: string[];
  /** What was sent with the requests. */
  bodies: string[];
}

function newTracker(): FakeTracker {
  return {
    before: null,
    calls: [],
    bodies: [],
    categories: [
      { id: 1, name: "Work", rules: [{ id: 9, kind: "app", value: "Editor" }] },
      { id: 2, name: "Fun", rules: [] },
    ],
    totals: [
      { app: "editor.exe", name: "Editor", website: "", category: 1, total: 3 * HOUR },
      { app: "player.exe", name: "Player", website: "", category: 0, total: HOUR },
    ],
    status: {
      paused: false,
      countVideos: true,
      excludedApps: [],
      titleFilters: [],
      addOnConnected: false,
      addOnFolder: "C:\\App\\extension",
    },
    blocks: [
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
    ],
  };
}

/** The tracker of the current test. Each test starts with a new one. */
export let tracker = newTracker();

function answer(path: string, options?: RequestInit): unknown {
  tracker.calls.push(`${options?.method ?? "GET"} ${path}`);
  if (typeof options?.body === "string") tracker.bodies.push(options.body);
  if (path.startsWith("/api/timeline")) return { blocks: tracker.blocks };
  if (path.startsWith("/api/totals"))
    return {
      places: tracker.totals,
      categories: [
        { id: 1, total: 3 * HOUR },
        { id: 0, total: HOUR },
      ],
      titles: [
        {
          app: "editor.exe",
          name: "Editor",
          website: "",
          category: 1,
          title: "notes",
          total: 2 * HOUR,
        },
        {
          app: "editor.exe",
          name: "Editor",
          website: "",
          category: 1,
          title: "brief",
          total: 30_000,
        },
      ],
    } satisfies Totals;
  if (path.startsWith("/api/active-time")) return { total: tracker.before };
  if (path === "/api/import-activitywatch") return { imported: 1234 };
  if (path === "/api/paused")
    tracker.status = { ...tracker.status, paused: !tracker.status.paused };
  if (path === "/api/count-videos")
    tracker.status = { ...tracker.status, countVideos: !tracker.status.countVideos };
  if (path === "/api/entry-categories") return { previous: [{ entry: 5, category: null }] };
  if (path.startsWith("/api/search"))
    return {
      found: 60,
      totals: [HOUR, 2 * HOUR, 3 * HOUR, 40 * HOUR],
      results: [
        {
          window: tracker.blocks[0]?.window ?? null,
          category: 1,
          label: "",
          total: HOUR,
          start: today + HOUR,
          end: today + 2 * HOUR,
        },
        { window: null, category: 0, label: "Lunch", total: HOUR, start: today, end: today + HOUR },
      ],
    } satisfies Found;
  if (path.startsWith("/api/backups"))
    return { names: ["2026-01-31", "before-restore"], problem: "" };
  if (path.startsWith("/api/categor")) return { categories: tracker.categories };
  if (path === "/api/title-filters")
    tracker.status = {
      ...tracker.status,
      ...(JSON.parse(options?.body as string) as Partial<Status>),
    };
  if (path.startsWith("/api/excluded-apps/")) {
    const app = decodeURIComponent(path.split("/").at(-1) ?? "");
    tracker.status = { ...tracker.status, excludedApps: options?.method === "PUT" ? [app] : [] };
  }
  return tracker.status;
}

/** Gives each test of a file a page without memory and a new invented tracker. */
export function startFakeTracker() {
  beforeEach(() => {
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    vi.stubGlobal("fetch", (path: string, options?: RequestInit) =>
      Promise.resolve(Response.json(answer(path, options))),
    );
    window.location.hash = "";
    localStorage.clear();
    tracker = newTracker();
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });
}

/** Shows the page with one of its tabs open. */
export function open(tab: string) {
  render(<App />);
  fireEvent.click(screen.getByRole("tab", { name: tab }));
}
