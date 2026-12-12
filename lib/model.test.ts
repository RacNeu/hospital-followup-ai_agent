import { APICallError } from "ai";
import { expect, test, vi } from "vitest";
import { AI_BUSY, AI_FAILED, BACKUP, MAIN, withBackup } from "./model";

const apiError = (statusCode: number) => new APICallError({ message: "raw provider text", url: "https://x", requestBodyValues: {}, statusCode });
vi.spyOn(console, "error").mockImplementation(() => {});

test("uses only the main model when it answers", async () => {
  const asked: string[] = [];
  expect(await withBackup(async (id) => (asked.push(id), "fine"))).toBe("fine");
  expect(asked).toEqual([MAIN]);
});

test("asks the backup model when the main one is busy or out of requests", async () => {
  for (const status of [429, 503]) {
    const asked: string[] = [];
    const out = await withBackup(async (id) => {
      asked.push(id);
      if (id === MAIN) throw apiError(status);
      return "from backup";
    });
    expect(out).toBe("from backup");
    expect(asked).toEqual([MAIN, BACKUP]);
  }
});

test("asks the backup model when the main one hangs", async () => {
  const out = await withBackup((id, signal) => (id === MAIN ? new Promise((_, no) => signal.addEventListener("abort", () => no(signal.reason))) : Promise.resolve("from backup")), { timeoutMs: 20 });
  expect(out).toBe("from backup");
});

test("when both are busy, says so in plain words without the provider's text", async () => {
  await expect(withBackup(() => Promise.reject(apiError(503)), { pauseMs: 1 })).rejects.toThrow(AI_BUSY);
});

test("another kind of failure is not called busy", async () => {
  await expect(withBackup(() => Promise.reject(apiError(400)), { pauseMs: 1 })).rejects.toThrow(AI_FAILED);
});
