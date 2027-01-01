import type { Block, Window } from "../api";
import { HOUR, MINUTE } from "../model/time";

const SECOND = 1000;
const FIRST_HOUR = 8;
const DAYS_OF_HISTORY = 420;

type Activity = Pick<Window, "app" | "name" | "website"> & { titles: string[] };

interface Step {
  minutes: number;
  /** What to do. A name that appears twice is done more. Empty while away. */
  doing: (keyof typeof ACTIVITIES)[];
  label?: string;
  watching?: boolean;
  /** Goes from one thing to the next in a minute or less. */
  isRestless?: boolean;
}

function app(name: string, program: string, titles: string[]): Activity {
  return { app: program, name, website: "", titles };
}

function site(website: string, titles: string[]): Activity {
  return { app: "chrome.exe", name: "Chrome", website, titles };
}

const ACTIVITIES = {
  code: app("VS Code", "code.exe", ["checkout.ts - shop", "cart.test.ts - shop", "README - shop"]),
  terminal: app("Terminal", "wt.exe", ["npm test", "git status"]),
  github: site("github.com", ["Fix the cart total - Pull request", "Issues - shop"]),
  claude: site("claude.ai", ["Plan the checkout page", "Explain a failing test"]),
  figma: site("figma.com", ["Checkout flow", "Icons"]),
  docs: site("developer.mozilla.org", ["CSS grid layout", "Array.prototype.reduce"]),
  course: site("learn.example.com", ["C++ course: pointers", "C++ course: classes"]),
  mail: site("mail.google.com", ["Inbox"]),
  chat: app("Slack", "slack.exe", ["design-team", "general"]),
  meeting: app("Zoom", "zoom.exe", ["Weekly planning"]),
  video: site("youtube.com", ["How bridges are built", "Ten-minute pasta"]),
  music: app("Spotify", "spotify.exe", ["Focus playlist"]),
  files: app("File Explorer", "explorer.exe", ["Downloads", "Invoices"]),
  notes: app("Notepad", "notepad.exe", ["ideas.txt"]),
  news: site("news.example.com", ["Today's headlines"]),
};

const WEEKDAY: Step[] = [
  { minutes: 25, doing: ["mail", "chat"] },
  { minutes: 105, doing: ["code", "code", "code", "github", "terminal", "claude"] },
  { minutes: 15, doing: [], label: "Coffee" },
  { minutes: 70, doing: ["code", "code", "docs", "terminal"] },
  { minutes: 30, doing: ["meeting"] },
  { minutes: 7, doing: ["chat", "mail", "github", "claude"], isRestless: true },
  { minutes: 50, doing: [], label: "Lunch" },
  { minutes: 50, doing: ["course", "course", "notes"] },
  { minutes: 70, doing: ["figma", "figma", "claude", "chat"] },
  { minutes: 20, doing: [] },
  { minutes: 45, doing: ["code", "code", "github", "chat"] },
  { minutes: 6, doing: ["terminal", "code", "claude", "docs"], isRestless: true },
  { minutes: 35, doing: ["code", "code", "github"] },
  { minutes: 25, doing: ["files", "news", "mail"] },
  { minutes: 70, doing: [], label: "Dinner" },
  { minutes: 60, doing: ["video", "video", "music"], watching: true },
];

const WEEKEND: Step[] = [
  { minutes: 35, doing: ["news", "mail"] },
  { minutes: 90, doing: [] },
  { minutes: 60, doing: ["course", "docs", "notes"] },
  { minutes: 120, doing: [], label: "Lunch" },
  { minutes: 110, doing: ["video", "music", "news"], watching: true },
];

/** Numbers from 0 to 1 that look random but are the same each time. */
function randomFrom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 2 ** 32;
  };
}

function pick<Item>(items: Item[], random: () => number): Item {
  const item = items[Math.floor(random() * items.length)];
  if (item === undefined) throw new Error("There is nothing to pick from.");
  return item;
}

/**
 * Invents one day of activity. The same day is always the same, and today is already complete.
 * @param midnight - The local start of the day.
 */
export function inventDay(midnight: number): Block[] {
  const day = Math.round(midnight / (24 * HOUR));
  const today = Math.round(new Date().setHours(0, 0, 0, 0) / (24 * HOUR));
  if (day > today || day < today - DAYS_OF_HISTORY) return [];
  const random = randomFrom(day);
  const weekday = new Date(midnight).getDay();
  const isWeekend = day !== today && (weekday === 0 || weekday === 6);
  const blocks: Block[] = [];
  let time = midnight + FIRST_HOUR * HOUR + Math.floor(random() * 70) * MINUTE;
  for (const { minutes, doing, label = "", watching = false, isRestless = false } of isWeekend
    ? WEEKEND
    : WEEKDAY) {
    const stepEnd = time + Math.round(minutes * (0.65 + random() * 0.7)) * MINUTE;
    while (time < stepEnd) {
      const length =
        doing.length > 0
          ? Math.round(isRestless ? 15 + random() * 60 : (3 + random() * 18) * 60) * SECOND
          : stepEnd - time;
      const end = Math.min(time + length, stepEnd);
      const { titles = [], ...place } = doing.length > 0 ? ACTIVITIES[pick(doing, random)] : {};
      const window =
        "app" in place
          ? {
              ...place,
              title: pick(titles, random),
              address: place.website && `https://${place.website}/`,
            }
          : null;
      blocks.push({
        start: time,
        end,
        window,
        watching: watching && window?.website === "youtube.com",
        category: 0,
        categoryChosen: false,
        entry: day * 1000 + blocks.length,
        label,
      });
      time = end;
    }
  }
  return blocks;
}
