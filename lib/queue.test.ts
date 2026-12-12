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

test("on track offers only each patient's newest check-in, so a stale 'doing well' reply is never sent", () => {
  const items = [c("m", "green", "pending", 1), c("m", "green", "pending", 2), c("m", "red", "pending", 3), c("j", "green", "pending", 3)];
  const g = groupQueue(items);
  expect(g.onTrack.map((x) => `${x.patientId}${x.day}`)).toEqual(["j3"]);
});

test("an emergency comes before every other open red, even a newer one", () => {
  const fall = { ...c("fall", "red", "escalated", 3), risk: { level: "red" as const, emergency: true, reasons: [] } };
  expect(sortQueue([c("a", "red", "pending", 4), fall]).map((x) => x.patientId)).toEqual(["fall", "a"]);
});

test("several messages in one day: an earlier 'doing well' is never offered after a later red one", () => {
  const g = groupQueue([c("j", "green", "pending", 1), c("j", "green", "pending", 1), c("j", "red", "escalated", 1)]);
  expect(g.onTrack).toEqual([]);
  expect(g.needs).toHaveLength(1);
});

test("a green reply after a red one still open is reviewed on its own, not sent in bulk", () => {
  const g = groupQueue([c("j", "red", "escalated", 1), c("j", "green", "pending", 1), c("k", "red", "approved", 1), c("k", "green", "pending", 1)]);
  expect(g.needs.map((x) => `${x.patientId}-${x.risk.level}`)).toEqual(["j-red", "j-green"]);
  expect(g.onTrack.map((x) => x.patientId)).toEqual(["k"]);
});
