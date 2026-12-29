/** The app and title of a window. */
export interface Window {
  app: string;
  title: string;
}

/** One stretch of the day, in UTC milliseconds. Its window is null while the user was away. */
export interface Block {
  start: number;
  end: number;
  window: Window | null;
  /** The user was watching a video without touching the PC. */
  watching: boolean;
}

/** What the tracker is allowed to record. */
export interface Status {
  paused: boolean;
  countVideos: boolean;
  excludedApps: string[];
}

async function request<Body>(path: string, options?: RequestInit): Promise<Body> {
  const response = await fetch(`/api/${path}`, options);
  if (!response.ok) throw new Error(`The tracker answered with error ${String(response.status)}.`);
  return (await response.json()) as Body;
}

/** Reads the blocks between two moments. */
export async function getTimeline(from: number, to: number): Promise<Block[]> {
  const { blocks } = await request<{ blocks: Block[] }>(
    `timeline?from=${String(from)}&to=${String(to)}`,
  );
  return blocks;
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
