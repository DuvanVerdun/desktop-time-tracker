import type { Block, Category, CategoryChoice, SearchResult, Status, Totals } from "../api";
import { placeOf } from "../model/apps";
import { mainCategory } from "../model/lanes";
import { sum } from "../model/sums";
import { dayRange, lengthOf, type Range } from "../model/time";
import { inventDay } from "./day";
import { findCategory } from "./findCategory";

const LONGEST_HISTORY = 420;
const RESULTS_SHOWN = 50;

const RULES: [name: string, apps: string[], websites: string[], titles: string[]][] = [
  ["Work", ["VS Code", "Terminal"], ["github.com", "claude.ai", "figma.com"], []],
  ["Learning", [], ["developer.mozilla.org"], ["course"]],
  ["Communication", ["Slack", "Zoom"], ["mail.google.com"], []],
  ["Entertainment", ["Spotify"], ["youtube.com"], []],
  ["Utilities", ["File Explorer", "Notepad"], [], []],
];

/** A tracker that only lives in the page, with invented data. Nothing is saved. */
export class SampleTracker {
  private status: Status = {
    paused: false,
    countVideos: true,
    excludedApps: ["passwords.exe"],
    titleFilters: ["bank"],
    addOnConnected: true,
    addOnFolder: "C:\\App\\extension",
  };
  private nextId = 100;
  private categories: Category[] = RULES.map(([name, apps, websites, titles], index) => ({
    id: index + 1,
    name,
    rules: [
      ...apps.map((value) => ({ id: this.nextId++, kind: "app" as const, value })),
      ...websites.map((value) => ({ id: this.nextId++, kind: "website" as const, value })),
      ...titles.map((value) => ({ id: this.nextId++, kind: "title" as const, value })),
    ],
  }));
  private readonly choices = new Map<number, number>();
  private readonly labels: (Range & { label: string })[] = [];
  private readonly deleted: Range[] = [];
  private readonly days = new Map<number, Block[]>();

  /** Answers a request like the server of the real tracker. */
  answer(url: string, method: string, body: string): unknown {
    const { pathname, searchParams } = new URL(url, "http://sample");
    const [, , name = "", id = "", action] = pathname.split("/").map(decodeURIComponent);
    const range = { start: Number(searchParams.get("from")), end: Number(searchParams.get("to")) };
    const sent = (body ? JSON.parse(body) : {}) as Record<string, unknown>;
    switch (name) {
      case "timeline":
        return { blocks: this.blocks(range) };
      case "totals":
        return this.totals(range);
      case "active-time":
        return {
          total: range.start < firstDay() ? null : timeOf(this.active(untilEndOfDay(range))),
        };
      case "search":
        return this.search(searchParams.get("words") ?? "", searchParams.getAll("since"));
      case "entry-categories":
        return { previous: this.choose(sent.choices as CategoryChoice[]) };
      case "away-label":
        this.labels.push({ ...range, label: String(sent.label) });
        return {};
      case "entries":
        this.deleted.push(range);
        return {};
      case "categories":
      case "category-rules":
        this.changeCategories(name, method, Number(id), action, sent);
        return { categories: this.categories };
      case "backups":
        return { names: ["2026-01-31", "2026-01-30"], problem: "" };
      case "import-activitywatch":
        return { imported: 0 };
      case "excluded-apps": {
        const others = this.status.excludedApps.filter((app) => app !== id);
        this.status = {
          ...this.status,
          excludedApps: method === "PUT" ? [...others, id] : others,
        };
        return this.status;
      }
      default:
        this.status = { ...this.status, ...sent };
        return this.status;
    }
  }

  private changeCategories(
    name: string,
    method: string,
    id: number,
    action: string | undefined,
    sent: Record<string, unknown>,
  ): void {
    if (name === "category-rules") {
      this.categories = this.categories.map((category) => ({
        ...category,
        rules: category.rules.filter((rule) => rule.id !== id),
      }));
    } else if (action === "rules") {
      const value = String(sent.value);
      const kind = value.includes(".") && !value.endsWith(".exe") ? "website" : "app";
      this.categories = this.categories.map((category) => ({
        ...category,
        rules: [
          ...category.rules.filter((rule) => rule.value !== value),
          ...(category.id === id ? [{ id: this.nextId++, kind, value } as const] : []),
        ],
      }));
    } else if (method === "POST") {
      const next = Math.max(0, ...this.categories.map((category) => category.id)) + 1;
      this.categories = [...this.categories, { id: next, name: String(sent.name), rules: [] }];
    } else if (method === "PUT") {
      this.categories = this.categories.map((category) =>
        category.id === id ? { ...category, name: String(sent.name) } : category,
      );
    } else if (method === "DELETE") {
      this.categories = this.categories.filter((category) => category.id !== id);
    }
  }

  private choose(choices: CategoryChoice[]): CategoryChoice[] {
    return choices.map(({ entry, category }) => {
      const previous = this.choices.get(entry) ?? null;
      if (category === null) this.choices.delete(entry);
      else this.choices.set(entry, category);
      return { entry, category: previous };
    });
  }

  private blocks({ start, end }: Range): Block[] {
    const blocks: Block[] = [];
    const first = Math.max(start, firstDay());
    for (
      let day = dayRange(first);
      day.start < Math.min(end, Date.now());
      day = dayRange(day.end)
    ) {
      const saved = this.days.get(day.start) ?? inventDay(day.start);
      this.days.set(day.start, saved);
      blocks.push(...saved);
    }
    return blocks
      .filter((block) => block.end > start && block.start < end)
      .filter((block) => !this.deleted.some((gone) => overlaps(gone, block)))
      .map((block) => ({
        ...block,
        start: Math.max(block.start, start),
        end: Math.min(block.end, end),
        category:
          this.choices.get(block.entry) ??
          (block.window ? findCategory(this.categories, block.window) : 0),
        categoryChosen: this.choices.has(block.entry),
        label: this.labels.findLast((label) => overlaps(label, block))?.label ?? block.label,
      }));
  }

  private active(range: Range): (Block & { window: NonNullable<Block["window"]> })[] {
    return this.blocks(range).flatMap((block) =>
      block.window ? [{ ...block, window: block.window }] : [],
    );
  }

  private totals(range: Range): Totals {
    const blocks = this.active(range);
    return {
      places: group(blocks, ({ window }) => placeOf(window)).map((same) => ({
        ...same[0].window,
        category: mainCategory(same) ?? 0,
        total: timeOf(same),
      })),
      categories: group(blocks, ({ category }) => String(category)).map((same) => ({
        id: same[0].category,
        total: timeOf(same),
      })),
      titles: group(blocks, ({ window }) => window.title)
        .slice(0, 10)
        .map((same) => ({
          ...same[0].window,
          category: mainCategory(same) ?? 0,
          total: timeOf(same),
        })),
    };
  }

  private search(text: string, since: string[]): unknown {
    const words = text.toLowerCase().split(" ");
    const found = this.blocks({ start: 0, end: Infinity }).filter(({ window, label }) => {
      const about = window ? `${window.name} ${window.title} ${window.address}` : label;
      return about !== "" && words.every((word) => about.toLowerCase().includes(word));
    });
    const results = group(found, ({ window, label }) => window?.title ?? label)
      .map((same): SearchResult => {
        const last = same.at(-1) ?? same[0];
        const { window, category, label, start, end } = last;
        return { window, category, label, start, end, total: timeOf(same) };
      })
      .sort((a, b) => b.start - a.start);
    return {
      found: results.length,
      results: results.slice(0, RESULTS_SHOWN),
      totals: since.map((moment) => timeOf(found.filter(({ start }) => start >= Number(moment)))),
    };
  }
}

/** Sample days are already complete, so they are only compared with complete ones. */
function untilEndOfDay({ start, end }: Range): Range {
  return { start, end: dayRange(end - 1).end };
}

function firstDay(): number {
  return dayRange(Date.now(), -LONGEST_HISTORY).start;
}

function overlaps(a: Range, b: Range): boolean {
  return a.start < b.end && a.end > b.start;
}

function timeOf(ranges: Range[]): number {
  return sum(ranges.map(lengthOf));
}

/** Puts items with the same key together, the longest groups first. */
function group<Item extends Range>(
  items: Item[],
  keyOf: (item: Item) => string,
): [Item, ...Item[]][] {
  const groups = new Map<string, [Item, ...Item[]]>();
  for (const item of items) {
    const same = groups.get(keyOf(item));
    if (same) same.push(item);
    else groups.set(keyOf(item), [item]);
  }
  return [...groups.values()].sort((a, b) => timeOf(b) - timeOf(a));
}

/** Makes the page talk to a sample tracker instead of the real one. */
export function startSampleTracker(): void {
  const tracker = new SampleTracker();
  window.fetch = (input, options) => {
    const url = input instanceof Request ? input.url : String(input);
    const body = typeof options?.body === "string" ? options.body : "";
    return Promise.resolve(Response.json(tracker.answer(url, options?.method ?? "GET", body)));
  };
}
