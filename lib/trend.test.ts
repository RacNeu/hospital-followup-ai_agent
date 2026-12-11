import { expect, test } from "vitest";
import { missedCheckIn, weightSeries } from "./trend";
import { NO_REPLY, seedPatients } from "./seed";
import type { CheckIn } from "./types";

const lito = seedPatients.find((p) => p.id === "lito")!;
const ci = (day: number, weightKg: number | null, extra: Partial<CheckIn> = {}): CheckIn => ({
  patientId: "lito", day, status: "pending", risk: { level: "green", emergency: false, reasons: [] },
  answers: { weightKg } as CheckIn["answers"], draftReply: "", nurseSummary: "", labelSources: [], ...extra,
});

test("weightSeries starts at discharge weight, one point per day, latest reading wins, skips nulls", () => {
  const s = weightSeries(lito, [ci(2, 61.7), ci(1, 61.6), ci(2, 61.9), ci(3, null), { ...ci(1, 99), patientId: "other" }]);
  expect(s).toEqual([{ day: 0, kg: 61.5 }, { day: 1, kg: 61.6 }, { day: 2, kg: 61.9 }]);
});

test("first missed check-in is amber with a follow-up in the patient's language", () => {
  const c = missedCheckIn(lito, 3, []);
  expect(c.risk).toEqual({ level: "amber", emergency: false, reasons: ["No reply to today's check-in"] });
  expect(c.draftReply).toBe(NO_REPLY.tl("Lito"));
  expect(c.status).toBe("pending");
});

test("second missed day in a row is red", () => {
  const prev = missedCheckIn(lito, 3, []);
  const c = missedCheckIn(lito, 4, [prev]);
  expect(c.risk.level).toBe("red");
  expect(c.risk.reasons).toContain("No reply for 2 days in a row");
});
