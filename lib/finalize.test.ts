import { expect, test } from "vitest";
import { finalizeCheckIn } from "./finalize";
import { EMERGENCY, seedPatients } from "./seed";
import type { Answers } from "./types";

const maria = seedPatients.find((p) => p.id === "maria")!;
const base: Answers = {
  weightKg: null, breathlessLyingDown: null, breathlessAtRest: null, ankleSwelling: null,
  chestPain: null, fainted: null, dizziness: null, missedMeds: [], medQuestion: null, otherConcerns: null,
};

test("emergency replaces the AI draft with the fixed template in the patient's language", () => {
  const c = finalizeCheckIn(maria, 3, { answers: { ...base, chestPain: true }, draftReply: "AI text", nurseSummary: "s" }, null, []);
  expect(c.draftReply).toBe(EMERGENCY.es);
  expect(c.status).toBe("escalated");
  expect(c.risk.emergency).toBe(true);
});

test("non-emergency keeps the AI draft pending nurse approval", () => {
  const c = finalizeCheckIn(maria, 1, { answers: base, draftReply: "Gracias", nurseSummary: "ok" }, null, []);
  expect(c).toMatchObject({ draftReply: "Gracias", status: "pending", patientId: "maria", day: 1 });
});

test("unknown language falls back to English emergency text", () => {
  const p = { ...maria, language: "xx" };
  const c = finalizeCheckIn(p, 1, { answers: { ...base, fainted: true }, draftReply: "", nurseSummary: "" }, null, []);
  expect(c.draftReply).toBe(EMERGENCY.en);
});
