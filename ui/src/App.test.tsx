import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { Block, Status } from "./api";
import { App } from "./App";
import { dayRange, HOUR } from "./time";

const today = dayRange(Date.now()).start;
let blocks: Block[];
let status: Status;
let calls: string[];

function answer(path: string, options?: RequestInit): unknown {
  calls.push(`${options?.method ?? "GET"} ${path}`);
  if (path.startsWith("/api/timeline")) return { blocks };
  if (path === "/api/paused") status = { ...status, paused: !status.paused };
  if (path === "/api/count-videos") status = { ...status, countVideos: !status.countVideos };
  if (path.startsWith("/api/excluded-apps/")) {
    const app = decodeURIComponent(path.split("/").at(-1) ?? "");
    status = { ...status, excludedApps: options?.method === "PUT" ? [app] : [] };
  }
  return status;
}

beforeEach(() => {
  calls = [];
  status = { paused: false, countVideos: true, excludedApps: [] };
  blocks = [
    {
      start: today + HOUR,
      end: today + 2 * HOUR,
      window: { app: "editor.exe", title: "notes" },
      watching: false,
    },
    { start: today + 2 * HOUR, end: today + 3 * HOUR, window: null, watching: false },
    {
      start: today + 3 * HOUR,
      end: today + 5 * HOUR,
      window: { app: "player.exe", title: "film" },
      watching: true,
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

test("shows a block's details after a click", async () => {
  render(<App />);
  fireEvent.click(await screen.findByRole("button", { name: /^Editor, notes, 01:00 to 02:00/ }));

  const details = screen.getByRole("region", { name: "Details" });
  expect(details.textContent).toContain("notes");
  expect(details.textContent).toContain("1h 0m");
});

test("stops tracking an app and tracks it again", async () => {
  render(<App />);
  fireEvent.click(await screen.findByRole("button", { name: /^Editor/ }));
  fireEvent.click(screen.getByRole("button", { name: "Stop tracking this app" }));

  await screen.findByRole("button", { name: "Not tracked anymore" });
  expect(calls).toContain("PUT /api/excluded-apps/editor.exe");

  fireEvent.click(screen.getByRole("button", { name: "Track editor.exe again", hidden: true }));
  await screen.findByRole("button", { name: "Stop tracking this app" });
});

test("shows time spent watching", async () => {
  render(<App />);
  fireEvent.click(await screen.findByRole("button", { name: /^Player, film, Watching, 03:00/ }));
  expect(screen.getByRole("region", { name: "Details" }).textContent).toContain("Watching 2h 0m");
});

test("stops counting videos as watching", async () => {
  render(<App />);
  const box = await screen.findByRole<HTMLInputElement>("checkbox", { name: /Count videos/ });
  expect(box.checked).toBe(true);
  fireEvent.click(box);

  await waitFor(() => {
    expect(box.checked).toBe(false);
  });
  expect(calls).toContain("PUT /api/count-videos");
});

test("pauses tracking", async () => {
  render(<App />);
  fireEvent.click(await screen.findByRole("button", { name: /Pause tracking/ }));
  await screen.findByText(/Nothing is being recorded/);
});

test("goes to the previous day", async () => {
  render(<App />);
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
