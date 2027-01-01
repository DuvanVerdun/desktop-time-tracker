import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { expect, test } from "vitest";
import { App } from "../App";
import { dayRange, HOUR, periodRange } from "../model/time";
import { startFakeTracker, today, tracker } from "../testing/fakeTracker";

startFakeTracker();

test("shows the time of each app", async () => {
  render(<App />);
  const row = await screen.findByRole("row", { name: /Editor/ });
  expect(row.textContent).toBe("Editor3h 0m75%");
  expect(screen.getByLabelText("Total active time").textContent).toBe("4h 0m");
  expect(screen.getByRole("region", { name: "Totals" }).textContent).toContain("Work75%");
});

test("shows the first apps and the rest as Other", async () => {
  tracker.totals = Array.from({ length: 9 }, (_, index) => ({
    app: `${String(index)}.exe`,
    name: `App ${String(index)}`,
    website: "",
    category: 0,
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
      expect(tracker.calls).toContain(`GET /api/totals?from=${String(start)}&to=${String(end)}`);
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
  tracker.totals = [
    ...tracker.totals,
    {
      app: "browser.exe",
      name: "Browser",
      website: "news.example.com",
      category: 0,
      total: 2 * HOUR,
    },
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
  tracker.before = 3 * HOUR;
  render(<App />);
  const more = await screen.findByText("more than yesterday at this time");
  expect(more.parentElement?.textContent).toContain("↑ 1h 0m");

  tracker.before = 5 * HOUR;
  fireEvent.click(screen.getByRole("button", { name: "Previous day" }));
  const less = await screen.findByText("less than the day before");
  expect(less.parentElement?.textContent).toContain("↓ 1h 0m");
  const { start, end } = dayRange(today, -2);
  expect(tracker.calls).toContain(`GET /api/active-time?from=${String(start)}&to=${String(end)}`);
});

test("compares nothing if the period before was not tracked", async () => {
  render(<App />);
  await waitFor(() => {
    expect(tracker.calls.some((call) => call.includes("active-time"))).toBe(true);
  });
  await screen.findByLabelText("Total active time");
  expect(screen.queryByText(/ than |^Same$/)).toBeNull();
});

test("puts apps under a minute in Other, and hides Other under a minute", async () => {
  const place = { website: "", app: "a.exe", category: 0 };
  tracker.totals = [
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

  tracker.totals = tracker.totals.slice(0, 2);
  render(<App />);
  const shorter = await screen.findByRole("table", { name: "Apps" });
  expect(within(shorter).getAllByRole("row")).toHaveLength(1);
});

test("shows the time of each category", async () => {
  render(<App />);
  const pattern = await screen.findByRole("region", { name: "Through the day" });
  expect(pattern.textContent).toContain("Work3h 0m");
});
