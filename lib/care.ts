import { finalizeCheckIn } from "./finalize";
import { assessRisk } from "./rules";
import { EMERGENCY } from "./seed";
import { missedCheckIn, weightSeries } from "./trend";
import type { Answers, ChatMsg, CheckIn, Med, Patient } from "./types";

// One record for both apps. Every function here takes the record and gives back a new one; nothing here talks to the network.

export type Item = {
  key: string;
  at: number;
  checkIn: CheckIn;
  via: "form" | "message" | "chat" | "camera" | "missed"; // form and message are check-ins; the others are alerts
  draft?: "writing" | "failed"; // no reply draft from the AI yet
  closed?: { at: number; how: string };
  replied?: number; // a message went out, but the patient still needs a call
};
export type Task = { id: string; patientId: string; kind: "call" | "visit" | "task"; title: string; due: number; tries?: number; done?: { at: number; outcome: string } };
export type Note = { id: string; patientId: string; at: number; by: string; text: string };
export type Care = {
  v: 1;
  offset: number; // days the demo clock has been moved forward
  patients: Patient[];
  chats: Record<string, ChatMsg[]>;
  companion: Record<string, ChatMsg[]>;
  items: Item[]; // in the order they arrived
  tasks: Task[];
  notes: Note[];
  seen: Record<string, number>; // how many care-team messages each patient has opened
};

export const DAY = 86_400_000;
export const NURSE = "Ana Reyes"; // made up, like every patient
export const uid = () => Math.random().toString(36).slice(2, 10);
const SLOT = 30 * 60_000;

export const midnight = (t: number) => new Date(t).setHours(0, 0, 0, 0);
export const sameDay = (a: number, b: number) => midnight(a) === midnight(b);
export const dayOf = (p: Patient, now: number) => Math.max(0, Math.round((midnight(now) - midnight(Date.parse(`${p.dischargeDate}T12:00`))) / DAY));
export const clock = (t: number) => new Date(t).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
export const firstName = (p: Patient) => p.name.split(" ")[0];

const patientOf = (c: Care, id: string) => c.patients.find((p) => p.id === id)!;
const say = (c: Care, id: string, m: Omit<ChatMsg, "day">, now: number): Care => ({
  ...c,
  chats: { ...c.chats, [id]: [...(c.chats[id] ?? []), { ...m, at: now, day: dayOf(patientOf(c, id), now) }] },
});

/** Fixed text: sent when the nurse books a call. */
export const CALL_BOOKED: Record<string, (time: string) => string> = {
  en: (t) => `Ana, your nurse, will call you at ${t}. Please keep your phone close.`,
  es: (t) => `Ana, su enfermera, le llamará a las ${t}. Por favor, tenga el teléfono cerca.`,
  tl: (t) => `Tatawagan po kayo ni Ana, ang inyong nars, sa oras na ${t}. Pakitabi po ang inyong telepono.`,
};

/** Weight on the last day before today that has one. */
export const weightBefore = (c: Care, p: Patient, now: number) =>
  weightSeries(p, c.items.map((i) => i.checkIn)).filter((w) => w.day < dayOf(p, now)).at(-1)?.kg ?? p.baselineWeightKg;

/** A check-in from the patient's app. The rules judge it here and now; the AI only drafts the reply afterwards. */
export function formItem(c: Care, p: Patient, answers: Answers, words: string, now: number): Item {
  const risk = assessRisk(p, answers, weightBefore(c, p, now));
  return {
    key: uid(),
    at: now,
    via: "form",
    draft: risk.emergency ? undefined : "writing",
    checkIn: {
      patientId: p.id,
      day: dayOf(p, now),
      patientText: words || undefined,
      answers,
      risk,
      draftReply: risk.emergency ? (EMERGENCY[p.language] ?? EMERGENCY.en) : "",
      nurseSummary: "",
      labelSources: [],
      status: risk.emergency ? "escalated" : "pending",
    },
  };
}

const either = (a: boolean | null, b: boolean | null) => (a || b ? true : (a ?? b));

/** What the patient ticked, plus what the AI read in their own words. The AI can add a warning sign, never remove one. */
export function mergeAnswers(form: Answers, read: Answers): Answers {
  const known = form.missedMeds.map((m) => m.toLowerCase());
  return {
    weightKg: form.weightKg ?? read.weightKg,
    breathlessLyingDown: either(form.breathlessLyingDown, read.breathlessLyingDown),
    breathlessAtRest: either(form.breathlessAtRest, read.breathlessAtRest),
    ankleSwelling: form.ankleSwelling === "worse" || read.ankleSwelling === "worse" ? "worse" : (form.ankleSwelling ?? read.ankleSwelling),
    chestPain: either(form.chestPain, read.chestPain),
    fainted: either(form.fainted, read.fainted),
    dizziness: either(form.dizziness, read.dizziness),
    missedMeds: [...form.missedMeds, ...read.missedMeds.filter((m) => !known.some((k) => m.toLowerCase().includes(k) || k.includes(m.toLowerCase())))],
    medQuestion: read.medQuestion ?? form.medQuestion,
    otherConcerns: read.otherConcerns,
  };
}

/** Puts the AI's reading and reply draft into a check-in that is already in the queue. Risk is worked out again by the rules. */
export function applyRead(c: Care, key: string, read: CheckIn, now: number): Care {
  const item = c.items.find((i) => i.key === key);
  if (!item) return c;
  const p = patientOf(c, item.checkIn.patientId);
  const answers = mergeAnswers(item.checkIn.answers, read.answers);
  const done = finalizeCheckIn(p, item.checkIn.day, { answers, draftReply: read.draftReply, nurseSummary: read.nurseSummary }, weightBefore(c, p, item.at), read.labelSources);
  const out = { ...c, items: c.items.map((i) => (i.key === key ? { ...i, draft: undefined, checkIn: { ...done, patientText: item.checkIn.patientText } } : i)) };
  return done.risk.emergency && !item.checkIn.risk.emergency ? say(out, p.id, { from: "system", text: done.draftReply }, now) : out;
}

const isMissed = (i: Item) => i.via === "missed";

/** Adds an alert or a check-in. Hearing from a patient settles their "no reply" alerts and replaces older thank-you drafts. */
export function addItem(c: Care, item: Item): Care {
  const heard = item.via !== "missed" && item.via !== "camera";
  const items = c.items.map((i) =>
    heard && i.checkIn.patientId === item.checkIn.patientId && !i.closed && i.checkIn.status !== "approved" && (isMissed(i) || (i.checkIn.risk.level === "green" && i.checkIn.status === "pending"))
      ? { ...i, closed: { at: item.at, how: isMissed(i) ? "Patient answered" : "Newer check-in" } }
      : i,
  );
  const out = { ...c, items: [...items, item] };
  return item.checkIn.risk.emergency ? say(out, item.checkIn.patientId, { from: "system", text: item.checkIn.draftReply }, item.at) : out;
}

export const markMissed = (c: Care, p: Patient, at: number): Care =>
  addItem(c, { key: uid(), at, via: "missed", checkIn: missedCheckIn(p, dayOf(p, at), c.items.map((i) => i.checkIn)) });

/** Words a patient wrote are always read by a person, also when no rule was tripped. */
const needsEyes = (i: Item) => i.checkIn.risk.level !== "green" || !!i.checkIn.patientText;

/** Several reasons as one line of text. */
export const because = (reasons: string[]) => reasons.map((r, i) => (i ? r[0].toLowerCase() + r.slice(1) : r)).join(", ");

export const isOpen = (i: Item) => !i.closed && i.checkIn.status !== "approved";

/** Sends the nurse's message. Green and amber are settled by it; a red patient stays open until someone has talked to them. */
export function sendReply(c: Care, key: string, text: string, now: number): Care {
  const item = c.items.find((i) => i.key === key)!;
  const red = item.checkIn.risk.level === "red";
  return say(
    {
      ...c,
      items: c.items.map((i) =>
        i.key !== key ? i : { ...i, replied: now, checkIn: { ...i.checkIn, draftReply: text, status: red ? i.checkIn.status : "approved" }, ...(red ? {} : { closed: { at: now, how: "Reply sent" } }) },
      ),
    },
    item.checkIn.patientId,
    { from: "nurse", text },
    now,
  );
}

export const openCall = (c: Care, id: string) => c.tasks.filter((t) => t.patientId === id && t.kind === "call" && !t.done).sort((a, b) => a.due - b.due)[0];

export function bookCall(c: Care, patientId: string, due: number, now: number): Care {
  const p = patientOf(c, patientId);
  const task: Task = { id: uid(), patientId, kind: "call", title: `Call ${firstName(p)}`, due };
  const open = c.tasks.filter((t) => !(t.patientId === patientId && t.kind === "call" && !t.done && sameDay(t.due, due))); // a new time replaces today's old one
  return say({ ...c, tasks: [...open, task] }, patientId, { from: "nurse", text: (CALL_BOOKED[p.language] ?? CALL_BOOKED.en)(clock(due)) }, now);
}

export const OUTCOMES = { reached: "Spoke with the patient", "no-answer": "No answer, try again later" } as const;
export type Outcome = keyof typeof OUTCOMES;

/** Records how a call went. Reaching the patient settles everything open; no answer moves the call to the next free time. */
export function finishCall(c: Care, taskId: string, outcome: Outcome, note: string, now: number): Care {
  const task = c.tasks.find((t) => t.id === taskId)!;
  const notes = [...c.notes, { id: uid(), patientId: task.patientId, at: now, by: NURSE, text: [`${task.title}: ${OUTCOMES[outcome].toLowerCase()}.`, note.trim()].filter(Boolean).join(" ") }];
  if (outcome === "no-answer") {
    const due = freeSlots(c.tasks, Math.max(now, task.due))[0];
    return { ...c, notes, tasks: c.tasks.map((t) => (t.id === taskId ? { ...t, due, tries: (t.tries ?? 0) + 1 } : t)) };
  }
  return {
    ...c,
    notes,
    tasks: c.tasks.map((t) => (t.id === taskId ? { ...t, done: { at: now, outcome: OUTCOMES[outcome] } } : t)),
    items: c.items.map((i) => (i.checkIn.patientId === task.patientId && isOpen(i) ? { ...i, draft: undefined, closed: { at: now, how: "Nurse called" } } : i)),
  };
}

/** The next half hours nobody has a call in. */
export function freeSlots(tasks: Task[], now: number, count = 4): number[] {
  const taken = new Set(tasks.filter((t) => !t.done).map((t) => Math.floor(t.due / SLOT)));
  const out: number[] = [];
  for (let t = Math.ceil((now + 5 * 60_000) / SLOT); out.length < count; t++) if (!taken.has(t)) out.push(t * SLOT);
  return out;
}

/** "settled" is a patient with a warning today that a nurse has dealt with: never called stable on the same day. */
export type RowState = "urgent" | "review" | "booked" | "waiting" | "settled" | "stable";
export type Row = {
  patient: Patient;
  state: RowState;
  open: Item[]; // worst first, then newest
  last?: Item;
  reasons: string[];
  call?: Task;
  kg: number;
  change: number; // since discharge
  checkedInToday: boolean;
  closedToday: boolean;
};

const ORDER: Record<RowState, number> = { urgent: 0, review: 1, booked: 2, waiting: 3, settled: 4, stable: 5 };
const LEVEL = { red: 0, amber: 1, green: 2 } as const;

/** One row per patient, most urgent first. */
export function rows(c: Care, now: number): Row[] {
  const sorted = c.patients.map((patient): Row => {
    const own = c.items.filter((i) => i.checkIn.patientId === patient.id);
    const open = own
      .filter(isOpen)
      .sort((a, b) => Number(b.checkIn.risk.emergency) - Number(a.checkIn.risk.emergency) || LEVEL[a.checkIn.risk.level] - LEVEL[b.checkIn.risk.level] || b.at - a.at);
    const last = own.at(-1);
    const call = openCall(c, patient.id);
    const checkedInToday = own.some((i) => sameDay(i.at, now) && (i.via === "form" || i.via === "message"));
    const closedToday = own.some((i) => i.closed && sameDay(i.closed.at, now) && i.closed.how !== "Newer check-in" && i.closed.how !== "Patient answered" && needsEyes(i));
    const bookedAt = call ? (c.chats[patient.id] ?? []).filter((m) => m.from === "nurse").at(-1)?.at ?? 0 : 0;
    // a call covers what was known when it was booked; a red sign after that is urgent again
    const worst = open.find((i) => needsEyes(i) && (!call || (i.checkIn.risk.level === "red" && i.at > bookedAt)));
    const state: RowState = worst ? (worst.checkIn.risk.level === "red" ? "urgent" : "review") : call && open.some(needsEyes) ? "booked" : closedToday ? "settled" : checkedInToday ? "stable" : "waiting";
    const kg = weightSeries(patient, own.map((i) => i.checkIn)).at(-1)!.kg;
    return {
      patient, state, open, last, call, kg, checkedInToday,
      change: Math.round((kg - patient.baselineWeightKg) * 10) / 10,
      // worst first; the same reason with another number is said once
      reasons: open
        .flatMap((i) => (i.checkIn.risk.reasons.length ? i.checkIn.risk.reasons : i.checkIn.patientText ? ["Wrote a note to read"] : []))
        .filter((r, n, all) => all.findIndex((x) => x.replace(/[\d.]+/g, "") === r.replace(/[\d.]+/g, "")) === n),
      closedToday,
    };
  });
  return sorted.sort((a, b) => ORDER[a.state] - ORDER[b.state] || Number(b.open[0]?.checkIn.risk.emergency ?? false) - Number(a.open[0]?.checkIn.risk.emergency ?? false) || (b.last?.at ?? 0) - (a.last?.at ?? 0));
}

/* ---------- the daily check-in message, sent to many patients at once ---------- */
/** Why this patient must not get the group message, or null. An urgent sign needs a voice on the phone. */
export const noHello = (r: Row): string | null =>
  r.open.some((i) => i.checkIn.risk.level === "red") ? (r.call && r.state !== "urgent" ? "Urgent. A call is booked." : "Urgent. Needs a call, not a message.") : null;

/** When today's message went to this patient. */
export const helloAt = (c: Care, id: string, now: number) => c.chats[id]?.findLast((m) => m.daily && m.at && sameDay(m.at, now))?.at;

/** Checked again here, because a patient can turn urgent while the nurse is still choosing. */
export function sayHello(c: Care, id: string, text: string, now: number): Care {
  const r = rows(c, now).find((x) => x.patient.id === id);
  return !r || noHello(r) ? c : say(c, id, { from: "nurse", text, daily: true }, now);
}

/** True when what the patient writes now is the answer to today's message, so it counts as their check-in. */
export const answersHello = (c: Care, id: string, now: number) =>
  !!helloAt(c, id, now) && !c.items.some((i) => i.checkIn.patientId === id && sameDay(i.at, now) && (i.via === "form" || i.via === "message"));

/* ---------- the nurse's own entries ---------- */
export const addTask = (c: Care, t: Omit<Task, "id">): Care => ({ ...c, tasks: [...c.tasks, { ...t, id: uid() }] });
export const finishTask = (c: Care, id: string, now: number): Care => ({ ...c, tasks: c.tasks.map((t) => (t.id === id ? { ...t, done: { at: now, outcome: "Done" } } : t)) });
export const moveTask = (c: Care, id: string, due: number): Care => ({ ...c, tasks: c.tasks.map((t) => (t.id === id ? { ...t, due } : t)) });
export const addNote = (c: Care, patientId: string, text: string, now: number): Care => ({ ...c, notes: [...c.notes, { id: uid(), patientId, at: now, by: NURSE, text }] });
export function addPatients(c: Care, incoming: Patient[]): Care {
  const fresh = incoming.filter((p) => !c.patients.some((x) => x.id === p.id));
  const empty = Object.fromEntries(fresh.map((p) => [p.id, []]));
  return { ...c, patients: [...c.patients, ...fresh], chats: { ...c.chats, ...empty }, companion: { ...c.companion, ...empty } };
}

const WATER_PILLS = ["furosemide", "lasix", "torsemide", "bumetanide", "hydrochlorothiazide", "chlorthalidone", "metolazone"];
/** Reads a typed medicine list, one per line: name, dose, when. */
export const parseMeds = (text: string): Med[] =>
  text
    .split("\n")
    .map((l) => l.split(",").map((s) => s.trim()))
    .filter(([name]) => name)
    .map(([name, dose = "", ...rest]) => ({ name: name.toLowerCase(), dose, schedule: rest.join(", ") || "as prescribed", isDiuretic: WATER_PILLS.some((w) => name.toLowerCase().includes(w)) }));
