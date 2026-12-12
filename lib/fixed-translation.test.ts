import { expect, test } from "vitest";
import { CRISIS_MESSAGE, EMERGENCY, FALL_MESSAGE, fixedTranslation } from "./seed";

test("fixed safety messages are read from their approved versions, not machine translated", () => {
  expect(fixedTranslation(EMERGENCY.es, "en")).toBe(EMERGENCY.en);
  expect(fixedTranslation(FALL_MESSAGE.es, "tl")).toBe(FALL_MESSAGE.tl);
  expect(fixedTranslation(CRISIS_MESSAGE.tl, "en")).toBe(CRISIS_MESSAGE.en);
});

test("anything without an approved version is left for machine translation", () => {
  expect(fixedTranslation(FALL_MESSAGE.es, "ko")).toBeUndefined();
  expect(fixedTranslation("Me siento bien.", "en")).toBeUndefined();
});
