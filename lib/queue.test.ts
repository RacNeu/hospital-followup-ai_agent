import { expect, test } from "vitest";
import { groupQueue, sortQueue } from "./queue";
import type { CheckIn } from "./types";

const c = (id: string, level: CheckIn["risk"]["level"], status: CheckIn["status"], day = 1): CheckIn => ({
  patientId: id, day, status, risk: { level, emergency: false, reasons: [] },
  answers: {} as CheckIn["answers"], draftReply: "", nurseSummary: "", labelSources: [],
});

test("open items first, red before amber before green; newest day first within a level", () => {
  const out = sortQueue([c("a", "green", "pending"), c("b", "red", "approved"), c("c", "amber", "pending"), c("d", "red", "escalated"), c("e", "amber", "pending", 2)]);
  expect(out.map((x) => x.patientId)).toEqual(["d", "e", "c", "a", "b"]);
});

test("groups: needs you (red/amber or escalated), on track (green pending), sent (approved)", () => {
  const items = [c("a", "green", "pending"), c("b", "red", "approved"), c("c", "amber", "pending"), c("d", "green", "escalated"), c("e", "red", "escalated")];
  const g = groupQueue(items);
  expect(g.needs.map((x) => x.patientId)).toEqual(["e", "c", "d"]);
  expect(g.onTrack.map((x) => x.patientId)).toEqual(["a"]);
  expect(g.sent.map((x) => x.patientId)).toEqual(["b"]);
});
