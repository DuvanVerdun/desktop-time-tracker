import { afterEach, beforeEach, expect, test, vi } from "vitest";
import code from "../../extension/background.js?raw";

interface Tab {
  active: boolean;
  title?: string;
  url?: string;
}

let windows: { focused: boolean; tabs: Tab[] }[];
let saved: Record<string, string>;
let badge: string;
let reports: { profile: string; page: { title: string; address: string } | null }[];
let report: () => void;
let loads = 0;

/** Runs the add-on in an invented Chrome. */
async function startAddOn() {
  const never = { addListener: () => undefined };
  vi.stubGlobal("chrome", {
    windows: { getAll: () => Promise.resolve(windows), onFocusChanged: never },
    storage: {
      local: {
        get: () => Promise.resolve({ ...saved }),
        set: (values: Record<string, string>) => {
          Object.assign(saved, values);
          return Promise.resolve();
        },
      },
    },
    action: {
      setBadgeText: ({ text }: { text: string }) => {
        badge = text;
        return Promise.resolve();
      },
      setTitle: () => Promise.resolve(),
    },
    runtime: {
      onInstalled: never,
      onStartup: {
        addListener: (listener: () => void) => {
          report = listener;
        },
      },
    },
    tabs: { onActivated: never, onUpdated: never },
    alarms: { onAlarm: never, create: () => undefined },
  });
  loads += 1;
  await import(`data:text/javascript,${encodeURIComponent(code)}#${String(loads)}`);
}

beforeEach(() => {
  windows = [];
  saved = {};
  badge = "";
  reports = [];
  vi.stubGlobal("fetch", (_: string, { body }: { body: string }) => {
    reports.push(JSON.parse(body) as (typeof reports)[number]);
    return Promise.resolve(new Response("{}"));
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

async function pageSent() {
  const before = reports.length;
  report();
  await vi.waitFor(() => {
    expect(reports).toHaveLength(before + 1);
  });
  return reports.at(-1)?.page;
}

test("sends the page in front without the private parts of its address", async () => {
  windows = [
    { focused: false, tabs: [{ active: true, title: "Other", url: "https://other.example.com/" }] },
    {
      focused: true,
      tabs: [
        { active: false, title: "Behind", url: "https://behind.example.com/" },
        { active: true, title: "News", url: "https://user:secret@example.com/a?token=1#part" },
      ],
    },
  ];
  await startAddOn();
  expect(await pageSent()).toEqual({ title: "News", address: "https://example.com/a" });
});

test("sends no address for pages that are not websites", async () => {
  await startAddOn();
  for (const url of ["chrome://settings/", "file:///C:/private/notes.html", undefined]) {
    windows = [{ focused: true, tabs: [{ active: true, title: "Page", ...(url && { url }) }] }];
    expect(await pageSent()).toEqual({ title: "Page", address: "" });
  }
});

test("says that no window it can see is in front, as with private windows", async () => {
  windows = [{ focused: false, tabs: [{ active: true, title: "News" }] }];
  await startAddOn();
  expect(await pageSent()).toBeNull();
});

test("keeps the name of the profile", async () => {
  await startAddOn();
  await pageSent();
  await startAddOn();
  await pageSent();
  expect(reports[0]?.profile).toBeTruthy();
  expect(reports[1]?.profile).toBe(reports[0]?.profile);
});

test("shows a mark while the tracker does not answer", async () => {
  await startAddOn();
  vi.stubGlobal("fetch", () => Promise.reject(new TypeError("Failed to fetch")));
  report();
  await vi.waitFor(() => {
    expect(badge).toBe("!");
  });
});
