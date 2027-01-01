import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { HOUR } from "../model/time";
import { startFakeTracker, open, today, tracker } from "../testing/fakeTracker";

startFakeTracker();

async function openApps() {
  open("Timeline");
  fireEvent.click(await screen.findByRole("button", { name: "By app" }));
}

test("shows a block's details after a click", async () => {
  await openApps();
  fireEvent.click(await screen.findByRole("button", { name: /Editor/ }));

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
  const [work] = tracker.blocks;
  if (!work?.window) throw new Error("There is no work.");
  const { window } = work;
  const short = ["Chat", "Mail"].map((name, index) => ({
    ...work,
    window: { ...window, app: name, name, title: "" },
    start: work.end + index * 60_000,
    end: work.end + (index + 1) * 60_000,
  }));
  tracker.blocks = [work, ...short];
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

test("stops tracking an app and tracks it again", async () => {
  await openApps();
  fireEvent.click(await screen.findByRole("button", { name: /Editor/ }));
  fireEvent.click(screen.getByRole("button", { name: "Stop tracking this app" }));

  await screen.findByRole("button", { name: "Not tracked anymore" });
  expect(tracker.calls).toContain("PUT /api/excluded-apps/editor.exe");

  fireEvent.click(screen.getByRole("tab", { name: "Settings" }));
  fireEvent.click(screen.getByRole("button", { name: "Privacy" }));
  fireEvent.click(screen.getByRole("button", { name: "Remove editor.exe" }));
  await waitFor(() => {
    expect(screen.queryByText("editor.exe")).toBeNull();
  });
});

test("shows time spent watching", async () => {
  await openApps();
  fireEvent.click(await screen.findByRole("button", { name: /Player/ }));
  expect(screen.getByRole("region", { name: "Details" }).textContent).toContain("Watching 2h 0m");
});

test("stops tracking a website by filtering its address", async () => {
  tracker.blocks = [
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
  await openApps();
  fireEvent.click(await screen.findByRole("button", { name: /news\.com/ }));
  fireEvent.click(screen.getByRole("button", { name: "Stop tracking this website" }));
  await screen.findByRole("button", { name: "Not tracked anymore" });
  expect(tracker.status.titleFilters).toEqual(["news.com"]);
});

test("changes the category of a block and undoes it", async () => {
  await openApps();
  fireEvent.click(await screen.findByRole("button", { name: /Editor/ }));
  fireEvent.change(screen.getByRole("combobox", { name: "Category" }), { target: { value: "2" } });
  fireEvent.click(await screen.findByRole("button", { name: "Undo" }));

  await waitFor(() => {
    expect(screen.queryByRole("button", { name: "Undo" })).toBeNull();
  });
  expect(tracker.bodies).toEqual([
    JSON.stringify({ choices: [{ entry: 5, category: 2 }] }),
    JSON.stringify({ choices: [{ entry: 5, category: null }] }),
  ]);
});

test("labels time away and undoes it", async () => {
  await openApps();
  fireEvent.click(await screen.findByRole("button", { name: /Away/ }));
  const field = screen.getByRole("textbox", { name: "What you did" });
  fireEvent.change(field, { target: { value: "Lunch" } });
  fireEvent.submit(field);
  fireEvent.click(await screen.findByRole("button", { name: "Undo" }));

  await waitFor(() => {
    expect(tracker.bodies).toEqual([
      JSON.stringify({ label: "Lunch" }),
      JSON.stringify({ label: "" }),
    ]);
  });
});

test("deletes time only after asking", async () => {
  const confirm = vi.fn(() => false);
  vi.stubGlobal("confirm", confirm);
  await openApps();
  fireEvent.click(await screen.findByRole("button", { name: /Editor/ }));
  const to = screen.getByLabelText("to");
  fireEvent.change(to, { target: { value: "01:30:00" } });
  fireEvent.submit(to);
  expect(confirm).toHaveBeenCalledOnce();
  expect(tracker.calls.some((call) => call.startsWith("DELETE"))).toBe(false);

  confirm.mockReturnValue(true);
  fireEvent.submit(to);
  expect(tracker.calls).toContain(
    `DELETE /api/entries?from=${String(today + HOUR)}&to=${String(today + 1.5 * HOUR)}`,
  );
});
