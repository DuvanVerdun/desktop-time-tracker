import { afterEach, expect, test, vi } from "vitest";
import { restoreBackup } from "./api";

afterEach(() => {
  vi.unstubAllGlobals();
});

function answerWith(body: string | null) {
  vi.stubGlobal("fetch", () => Promise.resolve(new Response(body, { status: 404 })));
}

test("shows the explanation of the tracker", async () => {
  answerWith(JSON.stringify({ error: "This backup is gone." }));
  await expect(restoreBackup("2026-01-31")).rejects.toThrow("This backup is gone.");
});

test("says that an older version is running if it does not know a request", async () => {
  answerWith(null);
  await expect(restoreBackup("2026-01-31")).rejects.toThrow("An older version");
});
