import { expect, test } from "vitest";
import { companionAlert, detectCrisis } from "./companion";
import { CRISIS_MESSAGE, seedPatients } from "./seed";

const maria = seedPatients.find((p) => p.id === "maria")!;

test.each([
  "Sometimes I think I should just kill myself",
  "I don't want to live anymore",
  "No quiero vivir así",
  "Pienso en quitarme la vida",
  "Gusto ko nang mamatay",
  "Ayaw ko nang mabuhay",
])("crisis detected: %s", (text) => {
  expect(detectCrisis(text)).toBe(true);
});

test.each(["I'm dying to see my grandkids", "This pill is killing my appetite", "Me siento triste hoy", "Medyo malungkot ako"])(
  "no crisis: %s",
  (text) => {
    expect(detectCrisis(text)).toBe(false);
  },
);

test("crisis alert is red, emergency, fixed message in the patient's language", () => {
  const c = companionAlert(maria, 2, "crisis", "Patient wrote about not wanting to live.");
  expect(c.risk).toEqual({ level: "red", emergency: true, reasons: ["Possible crisis in companion chat"] });
  expect(c.draftReply).toBe(CRISIS_MESSAGE.es);
  expect(c.status).toBe("escalated");
});

test("distress alert is amber and pending, with the nurse note as summary", () => {
  const c = companionAlert(maria, 2, "distress", "Feels lonely since coming home.");
  expect(c.risk).toEqual({ level: "amber", emergency: false, reasons: ["Seems low or anxious in companion chat"] });
  expect(c.nurseSummary).toBe("Feels lonely since coming home.");
  expect(c.status).toBe("pending");
});
