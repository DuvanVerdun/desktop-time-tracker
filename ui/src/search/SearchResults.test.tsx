import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { App } from "../App";
import { periodRange } from "../model/time";
import { startFakeTracker, today, tracker } from "../testing/fakeTracker";

startFakeTracker();

test("searches and opens a result in the timeline", async () => {
  render(<App />);
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "note" } });
  await screen.findByRole("button", { name: /Lunch/ });
  const starts = (["day", "week", "month"] as const).map((name) => periodRange(today, name).start);
  const since = [...starts, 0].map((start) => `&since=${String(start)}`).join("");
  expect(tracker.calls).toContain(`GET /api/search?words=note${since}`);
  expect(screen.getByRole("region", { name: "Search results" }).textContent).toContain(
    "Today1h 0mThis week2h 0mThis month3h 0mAll time40h 0m",
  );
  expect(screen.getByRole("region", { name: "Search results" }).textContent).toContain("58 older");

  const scroll = vi.fn();
  Element.prototype.scrollIntoView = scroll;
  fireEvent.click(screen.getByRole("button", { name: /notes/ }));
  const details = await screen.findByRole("region", { name: "Details" });
  expect(details.textContent).toContain("Editor");
  expect(scroll).toHaveBeenCalledOnce();
});
