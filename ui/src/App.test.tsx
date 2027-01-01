import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { App } from "./App";
import { readTheme } from "./model/theme";
import { dayRange } from "./model/time";
import { startFakeTracker, open, today, tracker } from "./testing/fakeTracker";

startFakeTracker();

test("switches between light and dark", () => {
  localStorage.setItem("theme", "light");
  render(<App />);
  fireEvent.click(screen.getByRole("button", { name: "Use the dark theme" }));
  expect(readTheme()).toBe("dark");
  expect(screen.getByRole("button", { name: "Use the light theme" })).toBeTruthy();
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
  expect(tracker.bodies).toEqual([
    JSON.stringify({ paused: true }),
    JSON.stringify({ paused: false }),
  ]);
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
  await screen.findByRole("button", { name: /Editor/ });
  tracker.blocks = [];
  fireEvent.click(screen.getByRole("button", { name: "Previous day" }));

  await screen.findByText("Nothing was recorded on this day.");
  expect(tracker.calls).toContain(
    `GET /api/timeline?from=${String(dayRange(today, -1).start)}&to=${String(today)}`,
  );
});

test("says when the tracker is not running", async () => {
  vi.stubGlobal("fetch", () => Promise.reject(new TypeError("Failed to fetch")));
  render(<App />);
  expect((await screen.findByRole("alert")).textContent).toContain("Is it running?");
});
