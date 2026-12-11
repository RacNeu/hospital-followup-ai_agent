import { expect, test } from "vitest";
import { sortQueue } from "./queue";
import type { CheckIn } from "./types";

const c = (id: string, level: CheckIn["risk"]["level"], status: CheckIn["status"], day = 1): CheckIn => ({
  patientId: id, day, status, risk: { level, emergency: false, reasons: [] },
  answers: {} as CheckIn["answers"], draftReply: "", nurseSummary: "", labelSources: [],
});

test("open items first, red before amber before green; newest day first within a level", () => {
  const out = sortQueue([c("a", "green", "pending"), c("b", "red", "approved"), c("c", "amber", "pending"), c("d", "red", "escalated"), c("e", "amber", "pending", 2)]);
  expect(out.map((x) => x.patientId)).toEqual(["d", "e", "c", "a", "b"]);
});
