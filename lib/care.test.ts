import { describe, expect, test } from "vitest";
import { addItem, applyRead, bookCall, dayOf, finishCall, formItem, freeSlots, markMissed, mergeAnswers, rows, sendReply, type Care } from "./care";
import { EMERGENCY, EMPTY_ANSWERS, seedPatients } from "./seed";
import type { Answers } from "./types";

const NOW = new Date(2026, 11, 13, 9, 0).getTime();
const HOUR = 3_600_000;
const maria = { ...seedPatients[0], dischargeDate: "2026-12-10" };
const john = { ...seedPatients[1], dischargeDate: "2026-12-10" };
const empty = (): Care => ({ v: 1, offset: 0, patients: [maria, john], chats: { maria: [], john: [] }, companion: { maria: [], john: [] }, items: [], tasks: [], notes: [], seen: {} });
const answers = (a: Partial<Answers>): Answers => ({ ...EMPTY_ANSWERS, ...a });
const state = (c: Care, id = "maria", now = NOW) => rows(c, now).find((r) => r.patient.id === id)!.state;

test("day counts from discharge", () => expect(dayOf(maria, NOW)).toBe(3));

describe("a check-in from the patient's form", () => {
  test("is judged by the rules at once, before any AI answers", () => {
    const first = addItem(empty(), formItem(empty(), maria, answers({ weightKg: 68.7 }), "", NOW - 24 * HOUR));
    const it = formItem(first, maria, answers({ weightKg: 69.9, breathlessLyingDown: true }), "", NOW);
    expect(it.checkIn.risk).toMatchObject({ level: "red", emergency: false });
    expect(it.checkIn.risk.reasons[0]).toContain("1.2 kg since yesterday");
    expect(it.draft).toBe("writing");
  });

  test("compares with the last reading from an earlier day, not with a second one today", () => {
    let c = addItem(empty(), formItem(empty(), maria, answers({ weightKg: 68.0 }), "", NOW - 24 * HOUR));
    c = addItem(c, formItem(c, maria, answers({ weightKg: 69.2 }), "", NOW - HOUR));
    expect(formItem(c, maria, answers({ weightKg: 69.3 }), "", NOW).checkIn.risk.level).toBe("red");
  });

  test("an emergency sign gets the fixed text and needs no draft", () => {
    const it = formItem(empty(), maria, answers({ chestPain: true }), "", NOW);
    expect(it.checkIn.draftReply).toBe(EMERGENCY.es);
    expect(it.checkIn.status).toBe("escalated");
    expect(it.draft).toBeUndefined();
  });
});

describe("what the AI reads in the patient's own words", () => {
  test("can add a warning sign but never take one away", () => {
    const m = mergeAnswers(answers({ breathlessLyingDown: true, chestPain: false, weightKg: 69 }), answers({ breathlessLyingDown: false, chestPain: true, weightKg: 60 }));
    expect(m).toMatchObject({ breathlessLyingDown: true, chestPain: true, weightKg: 69 });
  });
  test("does not list the same missed medicine twice", () => {
    expect(mergeAnswers(answers({ missedMeds: ["furosemide"] }), answers({ missedMeds: ["Furosemide 40 mg", "lisinopril"] })).missedMeds).toEqual(["furosemide", "lisinopril"]);
  });
});

test("a question passed on from the chat stays in the queue even when the AI finds nothing medical in it", () => {
  let c = addItem(empty(), formItem(empty(), maria, answers({ medQuestion: "My knee hurts" }), "", NOW));
  c = applyRead(c, c.items[0].key, { ...c.items[0].checkIn, answers: answers({}), draftReply: "Hola", nurseSummary: "Knee pain." }, NOW);
  expect(state(c)).toBe("review");
  expect(c.items[0].checkIn.draftReply).toBe("Hola");
});

describe("the nurse's queue", () => {
  const red = () => addItem(empty(), formItem(empty(), maria, answers({ weightKg: 70.2 }), "", NOW));

  test("shows each patient once, most urgent first", () => {
    let c = addItem(red(), formItem(red(), maria, answers({ dizziness: true }), "", NOW + 1));
    c = addItem(c, formItem(c, john, answers({ weightKg: 92 }), "", NOW + 2));
    expect(rows(c, NOW).map((r) => [r.patient.id, r.state])).toEqual([["maria", "urgent"], ["john", "stable"]]);
  });

  test("a patient who has not checked in today is waiting, not stable", () => expect(state(empty())).toBe("waiting"));

  test("a booked call takes the patient out of urgent, and a finished call out of the queue", () => {
    let c = bookCall(red(), "maria", NOW + HOUR, NOW);
    expect(state(c)).toBe("booked");
    expect(c.chats.maria.at(-1)).toMatchObject({ from: "nurse" });
    c = finishCall(c, c.tasks[0].id, "reached", "Took her pill.", NOW + HOUR);
    expect(state(c, "maria", NOW + HOUR)).toBe("settled");
    expect(rows(c, NOW + HOUR).find((r) => r.patient.id === "maria")!.closedToday).toBe(true);
    expect(c.notes[0].text).toContain("Took her pill.");
  });

  test("a call nobody answered stays booked, at a later time", () => {
    const c = bookCall(red(), "maria", NOW, NOW);
    const after = finishCall(c, c.tasks[0].id, "no-answer", "", NOW);
    expect(after.tasks[0].done).toBeUndefined();
    expect(after.tasks[0].due).toBeGreaterThan(NOW);
    expect(state(after)).toBe("booked");
  });

  test("a new warning sign after the call was booked puts the patient back in urgent", () => {
    let c = bookCall(red(), "maria", NOW + HOUR, NOW);
    c = addItem(c, formItem(c, maria, answers({ chestPain: true }), "", NOW + 60_000));
    expect(state(c)).toBe("urgent");
  });

  test("a message alone does not clear a red patient; they still need a call", () => {
    const c = red();
    const sent = sendReply(c, c.items[0].key, "Hola", NOW);
    expect(sent.chats.maria.at(-1)?.text).toBe("Hola");
    expect(state(sent)).toBe("urgent");
  });

  test("a sent reply clears an amber patient", () => {
    let c = addItem(empty(), formItem(empty(), maria, answers({ dizziness: true }), "", NOW));
    c = sendReply(c, c.items[0].key, "Hola", NOW);
    expect(state(c)).toBe("settled");
  });

  test("answering after a missed day closes the missed-day alert", () => {
    let c = markMissed(empty(), maria, NOW - 24 * HOUR);
    expect(state(c)).toBe("review");
    c = addItem(c, formItem(c, maria, answers({ weightKg: 68 }), "", NOW));
    expect(state(c)).toBe("stable");
  });

  test("a note from a patient is put in front of the nurse even when no rule was tripped", () => {
    const c = addItem(empty(), formItem(empty(), maria, answers({ weightKg: 68 }), "Extraño a mi hermana.", NOW));
    expect(state(c)).toBe("review");
  });

  test("a camera alert is not a check-in, also after the record was saved and loaded", () => {
    const alert = { ...formItem(empty(), maria, answers({}), "", NOW), via: "camera" as const };
    expect(rows(JSON.parse(JSON.stringify(addItem(empty(), alert))), NOW).find((r) => r.patient.id === "maria")!.checkedInToday).toBe(false);
  });

  test("the same reason on two days is said once, with the newest number", () => {
    let c = addItem(empty(), formItem(empty(), maria, answers({ weightKg: 70 }), "", NOW - 24 * HOUR));
    c = addItem(c, formItem(c, maria, answers({ weightKg: 70.4 }), "", NOW));
    const said = rows(c, NOW).find((r) => r.patient.id === "maria")!.reasons.filter((r) => r.includes("since discharge"));
    expect(said).toEqual(["Weight up 2.4 kg since discharge"]);
  });

  test("two missed days in a row are urgent", () => {
    const c = markMissed(markMissed(empty(), maria, NOW - 24 * HOUR), maria, NOW);
    expect(state(c)).toBe("urgent");
  });
});

test("call times on offer are in the future and never double booked", () => {
  const c = bookCall(empty(), "maria", freeSlots([], NOW)[0], NOW);
  const next = freeSlots(c.tasks, NOW);
  expect(next).not.toContain(c.tasks[0].due);
  expect(next.every((t) => t > NOW)).toBe(true);
});
