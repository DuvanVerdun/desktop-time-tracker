import { expect, test } from "vitest";
import { totalsOfApps } from "./apps";

test("a browser counts with all its websites", () => {
  const editor = { app: "editor.exe", name: "Editor", website: "", category: 0, total: 5 };
  const news = {
    app: "browser.exe",
    name: "Browser",
    website: "news.example.com",
    category: 0,
    total: 4,
  };
  const mail = {
    app: "browser.exe",
    name: "Browser",
    website: "mail.example.com",
    category: 0,
    total: 3,
  };
  expect(totalsOfApps([mail, editor, news])).toEqual([
    { app: "browser.exe", name: "Browser", total: 7, places: [mail, news] },
    { app: "editor.exe", name: "Editor", total: 5, places: [editor] },
  ]);
});
