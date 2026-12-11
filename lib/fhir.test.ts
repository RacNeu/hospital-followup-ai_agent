import { expect, test } from "vitest";
import { toPatient } from "./fhir";

const fhirPatient = {
  resourceType: "Patient",
  id: "abc",
  name: [{ given: ["Loyd"], family: "Connelly", prefix: ["Mr."] }],
  birthDate: "1950-06-09",
  communication: [{ language: { coding: [{ code: "es-MX" }] } }],
};
const meds = [
  { medicationCodeableConcept: { text: "Lasix 40mg" } },
  { medicationCodeableConcept: { text: "10 ML Furosemide 10 MG/ML Injection" } },
  { medicationCodeableConcept: { coding: [{ display: "24 HR metoprolol succinate 100 MG Extended Release Oral Tablet" }] } },
  { medicationCodeableConcept: { text: "24hr nicotine transdermal patch" } },
];

test("maps a FHIR patient, oral meds and latest weight into a Patient", () => {
  const p = toPatient(fhirPatient, meds, 83.2861, "2026-12-12")!;
  expect(p).toMatchObject({
    id: "fhir-abc",
    name: "Loyd Connelly",
    age: 76,
    language: "es",
    baselineWeightKg: 83.3,
    dischargeDate: "2026-12-12",
    script: {},
  });
  expect(p.meds.map((m) => m.name)).toEqual(["Lasix 40mg", "24 HR metoprolol succinate 100 MG Extended Release Oral Tablet"]);
  expect(p.meds[0].isDiuretic).toBe(true);
  expect(p.meds[1].isDiuretic).toBe(false);
});

test("deceased patients are skipped", () => {
  expect(toPatient({ ...fhirPatient, deceasedDateTime: "2012-06-16" }, meds, 80, "2026-12-12")).toBeNull();
});

test("missing weight or language falls back sensibly", () => {
  const p = toPatient({ ...fhirPatient, communication: undefined }, [], null, "2026-12-12");
  expect(p).toBeNull(); // no weight → cannot follow weight rules, skip
  const q = toPatient({ ...fhirPatient, communication: undefined }, [], 70, "2026-12-12")!;
  expect(q.language).toBe("en");
});
