import { expect, test } from "vitest";
import { CRISIS_MESSAGE, EMERGENCY, FALL_MESSAGE, fixedTranslation, LANGUAGE_NAMES, RECEIVED } from "./seed";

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
