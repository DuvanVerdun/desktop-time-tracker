import { afterEach, expect, test, vi } from "vitest";
import activeTime from "../../tests/server/answers/active-time.json";
import backups from "../../tests/server/answers/backups.json";
import categories from "../../tests/server/answers/categories.json";
import search from "../../tests/server/answers/search.json";
import status from "../../tests/server/answers/status.json";
import timeline from "../../tests/server/answers/timeline.json";
import totals from "../../tests/server/answers/totals.json";
import * as api from "./api";

/** A type as TypeScript sees it in a JSON file, where every text is just a `string`. */
type InJson<Value> = Value extends string
  ? string
  : Value extends object
    ? { [Key in keyof Value]: InJson<Value[Key]> }
    : Value;

afterEach(() => {
  vi.unstubAllGlobals();
});

async function read<Data>(load: () => Promise<Data>, answer: unknown): Promise<Data> {
  vi.stubGlobal("fetch", () => Promise.resolve(Response.json(answer)));
  return load();
}

test("the page understands the answers that the tracker is tested to give", async () => {
  expect(await read(() => api.getTimeline(0, 1), timeline)).toEqual(
    timeline.blocks satisfies InJson<api.Block[]>,
  );
  expect(await read(() => api.getTotals(0, 1), totals)).toEqual(
    totals satisfies InJson<api.Totals>,
  );
  expect(await read(() => api.getActiveTime(0, 1), activeTime)).toEqual(
    activeTime satisfies { total: number | null },
  );
  expect(await read(() => api.search("film", [0]), search)).toEqual(
    search satisfies InJson<api.Found>,
  );
  expect(await read(api.getCategories, categories)).toEqual(
    categories.categories satisfies InJson<api.Category[]>,
  );
  expect(await read(api.getStatus, status)).toEqual(status satisfies InJson<api.Status>);
  expect(await read(api.getBackups, backups)).toEqual(backups satisfies InJson<api.BackupList>);
});
