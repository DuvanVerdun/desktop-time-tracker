import { build } from "vite";
import { beforeAll, expect, test } from "vitest";

let styles: string;

beforeAll(async () => {
  const result = await build({ logLevel: "silent", build: { write: false } });
  const { output } = Array.isArray(result) ? (result[0] ?? { output: [] }) : { output: [] };
  const files = "output" in result ? result.output : output;
  const file = files.find(({ fileName }) => fileName.endsWith(".css"));
  styles = file && "source" in file ? String(file.source) : "";
}, 60_000);

test("the built page keeps colors that follow the chosen theme", () => {
  expect(styles).toContain("light-dark(");
});

test("the built page has its fonts in files, because the tracker blocks those inside styles", () => {
  expect(styles).toContain(".woff2");
  expect(styles.includes("data:font")).toBe(false);
});
