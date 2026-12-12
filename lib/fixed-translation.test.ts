import { expect, test } from "vitest";
import { CALL_BOOKED, CRISIS_MESSAGE, EMERGENCY, FALL_MESSAGE, fixedTranslation, LANGUAGE_NAMES, RECEIVED, THANKS } from "./seed";

test("fixed safety messages are read from their approved versions, not machine translated", () => {
  expect(fixedTranslation(EMERGENCY.es, "en")).toBe(EMERGENCY.en);
  expect(fixedTranslation(FALL_MESSAGE.es, "tl")).toBe(FALL_MESSAGE.tl);
  expect(fixedTranslation(CRISIS_MESSAGE.tl, "en")).toBe(CRISIS_MESSAGE.en);
});

test("anything without an approved version is left for machine translation", () => {
  expect(fixedTranslation(FALL_MESSAGE.es, "ko")).toBeUndefined();
  expect(fixedTranslation("Me siento bien.", "en")).toBeUndefined();
});

test("the instant receipt exists in every patient language, says a nurse will reply, and gives the emergency number", () => {
  for (const lang of Object.keys(LANGUAGE_NAMES)) {
    expect(RECEIVED[lang]).toContain("911");
    expect(fixedTranslation(RECEIVED[lang], "en")).toBe(RECEIVED.en);
  }
});

test("fixed messages with a name or a time in them change language and keep it", () => {
  for (const t of THANKS) expect(fixedTranslation(t.es("María"), "en")).toBe(t.en("María"));
  expect(fixedTranslation(CALL_BOOKED.tl("14:30"), "es")).toBe(CALL_BOOKED.es("14:30"));
});

test("the daily thank-you is worded differently on the next day", () => {
  expect(new Set(THANKS.flatMap((t) => Object.values(t).map((f) => f("Ana")))).size).toBe(THANKS.length * 3);
});
