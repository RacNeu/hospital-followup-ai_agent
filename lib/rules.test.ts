import { describe, expect, test } from "vitest";
import { assessRisk } from "./rules";
import type { Answers, Patient } from "./types";

const patient: Patient = {
  id: "p1",
  name: "Test",
  age: 70,
  language: "en",
  dischargeDate: "2026-12-10",
  diagnosis: "Heart failure",
  baselineWeightKg: 80,
  meds: [
    { name: "furosemide", dose: "40 mg", schedule: "morning", isDiuretic: true },
    { name: "lisinopril", dose: "10 mg", schedule: "morning", isDiuretic: false },
  ],
  script: {},
  nextAppointment: "Clinic, Dec 16",
};

const normal: Answers = {
  weightKg: 80.2,
  breathlessLyingDown: false,
  breathlessAtRest: false,
  ankleSwelling: "none",
  chestPain: false,
  fainted: false,
  dizziness: false,
  missedMeds: [],
  medQuestion: null,
  otherConcerns: null,
};

describe("assessRisk", () => {
  test("green when all normal", () => {
    expect(assessRisk(patient, normal, 80.1)).toEqual({ level: "green", emergency: false, reasons: [] });
  });

  test("red when +1.2 kg vs yesterday", () => {
    const r = assessRisk(patient, { ...normal, weightKg: 81.4 }, 80.2);
    expect(r.level).toBe("red");
    expect(r.reasons.join(" ")).toContain("1.2 kg");
  });

  test("red when +2.0 kg vs baseline", () => {
    const r = assessRisk(patient, { ...normal, weightKg: 82.0 }, 81.5);
    expect(r.level).toBe("red");
    expect(r.reasons.join(" ")).toContain("since discharge");
  });

  test("null weight skips weight rules", () => {
    expect(assessRisk(patient, { ...normal, weightKg: null }, 80).level).toBe("green");
  });

  test("chest pain → red + emergency", () => {
    const r = assessRisk(patient, { ...normal, chestPain: true }, 80);
    expect(r).toMatchObject({ level: "red", emergency: true });
  });

  test("one amber → amber", () => {
    expect(assessRisk(patient, { ...normal, breathlessLyingDown: true }, 80).level).toBe("amber");
  });

  test("two ambers → red", () => {
    const r = assessRisk(patient, { ...normal, ankleSwelling: "worse", dizziness: true }, 80);
    expect(r).toMatchObject({ level: "red", emergency: false });
  });

  test("missed non-diuretic is not amber", () => {
    expect(assessRisk(patient, { ...normal, missedMeds: ["lisinopril"] }, 80).level).toBe("green");
  });

  test("medicine question is amber so a nurse answers it", () => {
    const r = assessRisk(patient, { ...normal, medQuestion: "Can I take ibuprofen?" }, 80);
    expect(r).toMatchObject({ level: "amber", reasons: ["Medicine question to answer"] });
  });

  test("missed diuretic is amber", () => {
    expect(assessRisk(patient, { ...normal, missedMeds: ["Furosemide 40mg"] }, 80).level).toBe("amber");
  });
});
