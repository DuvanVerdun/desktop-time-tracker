import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { App } from "../App";
import { readCalendar } from "../model/calendar";
import { readTheme } from "../model/theme";
import { periodRange } from "../model/time";
import { startFakeTracker, open, tracker } from "../testing/fakeTracker";

startFakeTracker();

async function openSettings(section: string) {
  open("Settings");
  fireEvent.click(await screen.findByRole("button", { name: section }));
}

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
  expect(tracker.calls).toContain("POST /api/import-activitywatch");
});

test("stops counting videos as watching", async () => {
  await openSettings("Tracking");
  const box = await screen.findByRole<HTMLInputElement>("checkbox", { name: /Count videos/ });
  expect(box.checked).toBe(true);
  fireEvent.click(box);

  await waitFor(() => {
    expect(box.checked).toBe(false);
  });
  expect(tracker.calls).toContain("PUT /api/count-videos");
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

test("explains how to install the add-on until it works", async () => {
  await openSettings("Tracking");
  await screen.findByText("C:\\App\\extension");
  cleanup();
  tracker.status = { ...tracker.status, addOnConnected: true };
  await openSettings("Tracking");
  await screen.findByText(/The Chrome add-on is working/);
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
    expect(tracker.calls).toEqual(
      expect.arrayContaining([
        "PUT /api/categories/1",
        "POST /api/categories/1/rules",
        "DELETE /api/category-rules/9",
        "DELETE /api/categories/1",
        "POST /api/categories",
      ]),
    );
  });
  expect(tracker.bodies).toContain(JSON.stringify({ value: "example.com" }));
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
    expect(tracker.calls).toContain(`GET /api/totals?from=${String(start)}&to=${String(end)}`);
  });
});

test("remembers the open section in the address", async () => {
  window.location.hash = "#settings/privacy";
  render(<App />);
  await screen.findByRole("textbox", { name: "Word to filter" });
  fireEvent.click(screen.getByRole("button", { name: "Data" }));
  expect(window.location.hash).toBe("#settings/data");
});

test("restores a backup only after asking", async () => {
  const confirm = vi.fn(() => false);
  vi.stubGlobal("confirm", confirm);
  await openSettings("Data");
  const list = await screen.findByRole("combobox", { name: "Backup" });
  expect(list.textContent).toMatch(/^Saturday, January 31(, 2026)?Before the last restore$/);
  fireEvent.click(screen.getByRole("button", { name: "Restore" }));
  expect(confirm).toHaveBeenCalledOnce();
  expect(tracker.calls).not.toContain("POST /api/backups/2026-01-31/restore");

  confirm.mockReturnValue(true);
  fireEvent.click(screen.getByRole("button", { name: "Restore" }));
  expect(tracker.calls).toContain("POST /api/backups/2026-01-31/restore");
});
