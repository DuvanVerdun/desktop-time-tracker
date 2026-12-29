/** The app and title of a window. */
export interface Window {
  app: string;
  /** The name people know the app by. */
  name: string;
  title: string;
  /** The web page, without private parts. Empty if it is not a website. */
  address: string;
  /** The site of the web page, such as `github.com`. */
  website: string;
}

/** One stretch of the day, in UTC milliseconds. Its window is null while the user was away. */
export interface Block {
  start: number;
  end: number;
  window: Window | null;
  /** The user was watching a video without touching the PC. */
  watching: boolean;
}

/** The active time spent in one app or website, in milliseconds. */
export interface PlaceTotal {
  app: string;
  name: string;
  website: string;
  total: number;
}

/** What the tracker is allowed to record. */
export interface Status {
  paused: boolean;
  countVideos: boolean;
  excludedApps: string[];
  /** Windows with one of these words in their title or address are not recorded. */
  titleFilters: string[];
  addOnConnected: boolean;
  /** Where the Chrome add-on is on this PC. */
  addOnFolder: string;
}

async function request<Body>(path: string, options?: RequestInit): Promise<Body> {
  const response = await fetch(`/api/${path}`, options);
  if (response.status === 404) {
    throw new Error("An older version of the app is running. Exit it and open it again.");
  }
  if (!response.ok) {
    const { error } = (await response.json()) as { error: string };
    throw new Error(error);
  }
  return (await response.json()) as Body;
}

/** Reads the blocks between two moments. */
export async function getTimeline(from: number, to: number): Promise<Block[]> {
  const { blocks } = await request<{ blocks: Block[] }>(
    `timeline?from=${String(from)}&to=${String(to)}`,
  );
  return blocks;
}

/** Reads the time per app and website between two moments, longest first. */
export async function getTotals(from: number, to: number): Promise<PlaceTotal[]> {
  const { places } = await request<{ places: PlaceTotal[] }>(
    `totals?from=${String(from)}&to=${String(to)}`,
  );
  return places;
}

/** Copies the last month from ActivityWatch and returns how many entries were added. */
export async function importActivityWatch(): Promise<number> {
  const { imported } = await request<{ imported: number }>("import-activitywatch", {
    method: "POST",
  });
  return imported;
}

/** Reads whether tracking is paused and which apps are excluded. */
export function getStatus(): Promise<Status> {
  return request("status");
}

/** Pauses or resumes tracking. */
export function setPaused(paused: boolean): Promise<Status> {
  return request("paused", { method: "PUT", body: JSON.stringify({ paused }) });
}

/** Chooses if watching a video counts as active time. */
export function setCountVideos(countVideos: boolean): Promise<Status> {
  return request("count-videos", { method: "PUT", body: JSON.stringify({ countVideos }) });
}

/** Stops tracking an app. */
export function excludeApp(app: string): Promise<Status> {
  return request(`excluded-apps/${encodeURIComponent(app)}`, { method: "PUT" });
}

/** Tracks an excluded app again. */
export function includeApp(app: string): Promise<Status> {
  return request(`excluded-apps/${encodeURIComponent(app)}`, { method: "DELETE" });
}

/** Replaces the words that keep a window from being recorded. */
export function setTitleFilters(titleFilters: string[]): Promise<Status> {
  return request("title-filters", { method: "PUT", body: JSON.stringify({ titleFilters }) });
}
