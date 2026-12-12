import { expect, test } from "vitest";
import { answersHello, bookCall, helloAt, noHello, rows, sayHello } from "./care";
import { fixedTranslation, HELLO, LANGUAGE_NAMES } from "./seed";
import { seedCare } from "./ward";

const NOW = new Date(2026, 11, 13, 9, 0).getTime();
const row = (c: ReturnType<typeof seedCare>, id: string) => rows(c, NOW).find((r) => r.patient.id === id)!;

test("a patient with an urgent sign gets a call, never the group message, also after the call is booked", () => {
  const c = seedCare(NOW);
  expect(noHello(row(c, "teresa"))).toBe("Urgent. Needs a call, not a message.");
  expect(noHello(row(bookCall(c, "teresa", NOW + 3_600_000, NOW), "teresa"))).toBe("Urgent. A call is booked.");
  for (const id of ["maria", "john", "lito", "rosa"]) expect(noHello(row(c, id))).toBeNull();
});

test("the message lands in the chosen patient's chat only, and is refused for an urgent patient", () => {
  const c = seedCare(NOW);
  const sent = sayHello(c, "maria", HELLO.es, NOW);
  expect(sent.chats.maria.at(-1)).toMatchObject({ from: "nurse", text: HELLO.es, daily: true, at: NOW });
  expect(sent.chats.john).toEqual(c.chats.john);
  expect(helloAt(sent, "maria", NOW)).toBe(NOW);
  expect(helloAt(sent, "john", NOW)).toBeUndefined();
  expect(sayHello(c, "teresa", HELLO.tl, NOW)).toBe(c);
});

test("sending it settles nothing and counts as no check-in", () => {
  const before = seedCare(NOW);
  expect(rows(sayHello(before, "lito", HELLO.tl, NOW), NOW).map((r) => [r.patient.id, r.state])).toEqual(rows(before, NOW).map((r) => [r.patient.id, r.state]));
});

test("what the patient writes back the same day is their check-in; without the message it is an ordinary note", () => {
  const c = seedCare(NOW);
  expect(answersHello(c, "maria", NOW)).toBe(false);
  const sent = sayHello(c, "maria", HELLO.es, NOW);
  expect(answersHello(sent, "maria", NOW + 3_600_000)).toBe(true);
  expect(answersHello(sent, "maria", NOW + 86_400_000)).toBe(false);
  // John has already checked in today, so his answer is a note
  expect(answersHello(sayHello(c, "john", HELLO.en, NOW), "john", NOW)).toBe(false);
});

test("the ready message exists in every patient language", () => {
  for (const lang of Object.keys(LANGUAGE_NAMES)) expect(fixedTranslation(HELLO.en, lang)).toBe(HELLO[lang]);
});
