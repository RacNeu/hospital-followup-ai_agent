import { expect, test } from "vitest";
import { bookCall, finishCall, formItem, addItem, rows } from "./care";
import { EMPTY_ANSWERS } from "./seed";
import { nextDay, seedCare } from "./ward";

const NOW = new Date(2026, 11, 13, 9, 0).getTime();
const DAY = 86_400_000;
const by = (c: ReturnType<typeof seedCare>, now: number) => Object.fromEntries(rows(c, now).map((r) => [r.patient.id, r.state]));

test("the sample ward opens with someone urgent, someone to review, and María still to check in", () => {
  expect(by(seedCare(NOW), NOW)).toMatchObject({ teresa: "urgent", lito: "review", rosa: "review", maria: "waiting", john: "stable", grace: "stable", amir: "stable", walter: "stable" });
});

test("it opens the same just after midnight", () => {
  const late = new Date(2026, 11, 13, 3, 0).getTime();
  expect(by(seedCare(late), late).teresa).toBe("urgent");
});

test("María's story: gain, call, better the next morning", () => {
  let c = seedCare(NOW);
  const maria = c.patients.find((p) => p.id === "maria")!;
  c = addItem(c, formItem(c, maria, { ...EMPTY_ANSWERS, weightKg: 70.0, breathlessLyingDown: true }, "", NOW));
  expect(rows(c, NOW)[0].patient.id).toBe("maria");
  c = bookCall(c, "maria", NOW + 3_600_000, NOW);
  c = finishCall(c, c.tasks.at(-1)!.id, "reached", "", NOW + 3_600_000);
  c = nextDay(c, NOW, "maria");
  expect(by(c, NOW + DAY).maria).toBe("waiting");
  c = addItem(c, formItem(c, maria, { ...EMPTY_ANSWERS, weightKg: 69.2 }, "", NOW + DAY));
  expect(by(c, NOW + DAY).maria).toBe("stable");
});

test("a patient who stays silent for two days becomes urgent the next morning", () => {
  expect(by(nextDay(seedCare(NOW), NOW, "maria"), NOW + DAY).lito).toBe("urgent");
});

test("two silent days are one alert, not two", () => {
  const c = nextDay(seedCare(NOW), NOW, "maria");
  expect(rows(c, NOW + DAY).find((r) => r.patient.id === "lito")!.reasons).toEqual(["No reply for 2 days in a row"]);
  expect(rows(c, NOW + DAY).find((r) => r.patient.id === "lito")!.open).toHaveLength(1);
});
