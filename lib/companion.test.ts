import { describe, expect, test } from "vitest";
import { companionAlert, detectCrisis, detectEmergency, tellsWeight } from "./companion";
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

describe("emergency signs told to Pip", () => {
  test.each([
    ["My chest hurts a lot", { chestPain: true }],
    ["I have chest pain", { chestPain: true }],
    ["Me duele el pecho", { chestPain: true }],
    ["Masakit po ang dibdib ko", { chestPain: true }],
    ["I can’t breathe", { breathlessAtRest: true }],
    ["No puedo respirar", { breathlessAtRest: true }],
    ["Hindi po ako makahinga", { breathlessAtRest: true }],
    ["I passed out this morning", { fainted: true }],
    ["No fever, but I have chest pain", { chestPain: true }],
  ])("%s", (text, want) => expect(detectEmergency(text)).toEqual(want));

  test.each(["I have no chest pain today", "No tengo dolor de pecho", "Wala pong sakit, masaya ako", "What a lovely morning", "My daughter is a chest surgeon"])("not an emergency: %s", (text) =>
    expect(detectEmergency(text)).toBeNull(),
  );
});

test("a weight told to Pip goes to the nurse", () => {
  for (const said of ["My weight is 92.4 kilos this morning", "hoy peso 70,2 kg", "70 kilo po ako", "I am 154 lbs"]) expect(tellsWeight(said)).toBe(true);
  for (const said of ["I have 3 grandchildren", "llamé a 2 amigas", "kumain ako ng 2 itlog"]) expect(tellsWeight(said)).toBe(false);
});
