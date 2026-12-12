import { expect, test } from "vitest";
import { reassures } from "./reassure";
import { CALL_BOOKED, HELLO, NO_REPLY, THANKS } from "./seed";
import drafts from "./ward-drafts.json";

test.each([
  "I am glad to hear that your weight remains stable.",
  "Your weight is normal.",
  "Everything looks good, María.",
  "There is nothing to worry about.",
  "Me alegra que su peso siga estable.",
  "Todo está bien, María.",
  "No se preocupe, María.",
  "Matatag po ang timbang ninyo.",
  "Huwag po kayong mag-alala.",
])("flags a verdict on the patient's health: %s", (t) => expect(reassures(t)).toBe(true));

test.each([
  "Did you sleep well? Please weigh yourself before 9:00.",
  "¿Durmió bien? La llamaré hoy.",
  "Thank you for telling me your weight today. I will call you this afternoon.",
  "Nakatulog po ba kayo nang maayos?",
  "That is good news, María. See you at the clinic.",
])("leaves an ordinary message alone: %s", (t) => expect(reassures(t)).toBe(false));

test("none of our own ready-made messages reassures", () => {
  const filled = [NO_REPLY, CALL_BOOKED, ...THANKS].flatMap((m) => Object.values(m).map((f) => f("María")));
  for (const t of [...filled, ...Object.values(HELLO)]) expect(reassures(t), t).toBe(false);
  for (const t of JSON.stringify(drafts).match(/"draftReply":"[^"]*"/g) ?? []) expect(reassures(t), t).toBe(false);
});
