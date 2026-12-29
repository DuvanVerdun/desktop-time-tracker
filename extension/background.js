const TRACKER = "http://127.0.0.1:5717/api/page";
const WINDOW_TYPES = ["normal", "popup", "app", "devtools"];
const HEARTBEAT = "heartbeat";

/** Drops what can hold private data, and addresses that are not websites. */
function cleanAddress(address) {
  const { protocol, origin, pathname } = new URL(address);
  return protocol === "https:" || protocol === "http:" ? origin + pathname : "";
}

/** Returns the page in front, or null if no window of this profile is in front. */
async function pageInFront() {
  const windows = await chrome.windows.getAll({
    populate: true,
    windowTypes: WINDOW_TYPES,
  });
  const tab = windows
    .find((window) => window.focused)
    ?.tabs?.find(({ active }) => active);
  if (!tab) return null;
  return {
    title: tab.title ?? "",
    address: tab.url ? cleanAddress(tab.url) : "",
  };
}

/** Returns a random name that tells this Chrome profile apart from others. */
async function profileName() {
  const { profile = crypto.randomUUID() } =
    await chrome.storage.local.get("profile");
  await chrome.storage.local.set({ profile });
  return profile;
}

async function showProblem(problem) {
  await chrome.action.setBadgeText({ text: problem ? "!" : "" });
  await chrome.action.setTitle({
    title: problem ?? "Time Tracker is recording websites.",
  });
}

async function send() {
  const body = JSON.stringify({
    profile: await profileName(),
    page: await pageInFront(),
  });
  try {
    const { ok } = await fetch(TRACKER, { method: "PUT", body });
    await showProblem(ok ? null : "Update Time Tracker to record websites.");
  } catch {
    await showProblem("Time Tracker is not running.");
  }
}

let queue = Promise.resolve();

/** Tells the tracker what is in front, one report after another. */
function report() {
  queue = queue.then(send, send);
}

chrome.runtime.onInstalled.addListener(report);
chrome.runtime.onStartup.addListener(report);
chrome.tabs.onActivated.addListener(report);
chrome.tabs.onUpdated.addListener((_, { title, url }) => {
  if (title !== undefined || url !== undefined) report();
});
chrome.windows.onFocusChanged.addListener(report, {
  windowTypes: WINDOW_TYPES,
});
chrome.alarms.onAlarm.addListener(report);
chrome.alarms.create(HEARTBEAT, { periodInMinutes: 0.5 });
