import type { Range } from "./model/time";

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
  /** The id of the category, or 0 for "Other". */
  category: number;
  /** The user chose the category by hand. */
  categoryChosen: boolean;
  /** The saved entry this is a part of. */
  entry: number;
  /** What the user did while away, in their words. */
  label: string;
}

/** The active time spent in one app or website, in milliseconds. */
export interface PlaceTotal {
  app: string;
  name: string;
  website: string;
  /** The category of most of its time. */
  category: number;
  total: number;
}

/** The active time spent in one window title. */
export interface TitleTotal extends PlaceTotal {
  title: string;
}

/** The active time spent between two moments, longest first. */
export interface Totals {
  places: PlaceTotal[];
  categories: { id: number; total: number }[];
  /** The most used window titles. */
  titles: TitleTotal[];
}

/** The part of a window that a rule looks at. */
export type RuleKind = "app" | "website" | "title";

/** A group of activities, and the rules that put windows into it. */
export interface Category {
  id: number;
  name: string;
  rules: { id: number; kind: RuleKind; value: string }[];
}

/** The category of one entry. Null means the one that the rules give it. */
export interface CategoryChoice {
  entry: number;
  category: number | null;
}

/** Everything done in one title, or a labeled time away. The times are those of the last use. */
export interface SearchResult {
  window: Window | null;
  category: number;
  label: string;
  total: number;
  start: number;
  end: number;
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

const OLD_VERSION = "An older version of the app is running. Exit it and open it again.";

/** The tracker always says what is wrong. Without an explanation, it doesn't know the request. */
async function readProblem(response: Response): Promise<string> {
  const text = await response.text();
  return text === "" ? OLD_VERSION : (JSON.parse(text) as { error: string }).error;
}

async function request<Body>(path: string, options?: RequestInit): Promise<Body> {
  const response = await fetch(`/api/${path}`, options);
  if (!response.ok) throw new Error(await readProblem(response));
  return (await response.json()) as Body;
}

/** Reads the blocks between two moments. */
export async function getTimeline(from: number, to: number): Promise<Block[]> {
  const { blocks } = await request<{ blocks: Block[] }>(
    `timeline?from=${String(from)}&to=${String(to)}`,
  );
  return blocks;
}

/** Reads the active time between two moments. */
export function getTotals(from: number, to: number): Promise<Totals> {
  return request(`totals?from=${String(from)}&to=${String(to)}`);
}

/** Reads only the sum of the active time. It is null if tracking started later than `from`. */
export function getActiveTime(from: number, to: number): Promise<{ total: number | null }> {
  return request(`active-time?from=${String(from)}&to=${String(to)}`);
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

/** Reads the categories in the order they were made. */
export async function getCategories(): Promise<Category[]> {
  const { categories } = await request<{ categories: Category[] }>("categories");
  return categories;
}

/** Makes a category without rules. */
export function addCategory(name: string): Promise<unknown> {
  return request("categories", { method: "POST", body: JSON.stringify({ name }) });
}

/** Changes the name of a category. */
export function renameCategory(id: number, name: string): Promise<unknown> {
  return request(`categories/${String(id)}`, { method: "PUT", body: JSON.stringify({ name }) });
}

/** Deletes a category and its rules. */
export function deleteCategory(id: number): Promise<unknown> {
  return request(`categories/${String(id)}`, { method: "DELETE" });
}

/**
 * Puts an app, a site or a word of titles into a category. If it was in another one, it moves.
 */
export function addRule(category: number, value: string): Promise<unknown> {
  return request(`categories/${String(category)}/rules`, {
    method: "POST",
    body: JSON.stringify({ value }),
  });
}

/** Deletes a rule. */
export function deleteRule(id: number): Promise<unknown> {
  return request(`category-rules/${String(id)}`, { method: "DELETE" });
}

/** Changes the category of some entries, and returns what to send to undo it. */
export async function chooseCategories(choices: CategoryChoice[]): Promise<CategoryChoice[]> {
  const { previous } = await request<{ previous: CategoryChoice[] }>("entry-categories", {
    method: "PUT",
    body: JSON.stringify({ choices }),
  });
  return previous;
}

/** Writes what the user did during a time away. An empty label removes it. */
export function setAwayLabel({ start, end }: Range, label: string): Promise<unknown> {
  return request(`away-label?from=${String(start)}&to=${String(end)}`, {
    method: "PUT",
    body: JSON.stringify({ label }),
  });
}

/** Deletes everything recorded in a range, forever. */
export function deleteTime({ start, end }: Range): Promise<unknown> {
  return request(`entries?from=${String(start)}&to=${String(end)}`, { method: "DELETE" });
}

/** What a search found, most recent first. Only the first results are included. */
export interface Found {
  results: SearchResult[];
  found: number;
  /** The time of everything that was found, since each moment that was asked for. */
  totals: number[];
}

/** Finds the titles, apps, addresses and labels that contain all the words. */
export function search(words: string, since: number[]): Promise<Found> {
  const moments = since.map((moment) => `&since=${String(moment)}`).join("");
  return request(`search?words=${encodeURIComponent(words)}${moments}`);
}

/** The daily copies, newest first, and why the last one failed, if it did. */
export interface BackupList {
  names: string[];
  problem: string;
}

/** Reads which backups there are. */
export function getBackups(): Promise<BackupList> {
  return request("backups");
}

/** Replaces everything with a backup. */
export function restoreBackup(name: string): Promise<unknown> {
  return request(`backups/${encodeURIComponent(name)}/restore`, { method: "POST" });
}
