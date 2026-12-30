/** @vitest-environment node */
import { build } from "vite";
import { expect, test } from "vitest";

test("the built page keeps colors that follow the chosen theme", async () => {
  const result = await build({ logLevel: "silent", build: { write: false } });
  const { output } = Array.isArray(result) ? (result[0] ?? { output: [] }) : { output: [] };
  const files = "output" in result ? result.output : output;
  const styles = files.find(({ fileName }) => fileName.endsWith(".css"));
  expect(styles && "source" in styles && String(styles.source)).toContain("light-dark(");
}, 60_000);
