import { addItem, dayOf, DAY, firstName, formItem, markMissed, midnight, NURSE, openCall, uid, type Care, type Item, type Task } from "./care";
import { EMPTY_ANSWERS, seedPatients } from "./seed";
import DRAFTS from "./ward-drafts.json";
import type { Answers, CheckIn, Patient } from "./types";

// A made-up ward. Nobody here is a real person.

/** Fixed reply to a check-in with nothing to act on. The nurse still presses send. It never says the patient is well. */
export const THANKS: Record<string, (first: string) => string> = {
  en: (n) => `Thank you, ${n}. I have read today's answers. Talk to you tomorrow morning. Ana`,
  es: (n) => `Gracias, ${n}. Ya leí sus respuestas de hoy. Hablamos mañana por la mañana. Ana`,
  tl: (n) => `Salamat po, ${n}. Nabasa ko na po ang mga sagot ninyo ngayong araw. Bukas po ulit ng umaga. Ana`,
};
export const thanks = (p: Patient) => (THANKS[p.language] ?? THANKS.en)(firstName(p));

const old = (id: string) => seedPatients.find((p) => p.id === id)!;
const meds = seedPatients[0].meds;
type Sample = {
  patient: Patient;
  out: number; // days since discharge
  kg: number[]; // one reading per day from day 1, oldest first
  visit: [place: string, inDays: number, hour: number];
  today?: { minutesAgo: number; answers?: Partial<Answers>; words?: string };
  scare?: { day: number; note: string }; // an earlier red day that a nurse settled
};
const person = (id: string, name: string, age: number, language: string, diagnosis: string, baselineWeightKg: number, phone: string, history: string[]): Patient => ({
  id, name, age, language, diagnosis, baselineWeightKg, phone, history, dischargeDate: "", nextAppointment: "", meds, script: {},
});

const WARD: Sample[] = [
  { patient: { ...old("maria"), phone: "555-0101", history: ["High blood pressure since 2009", "Type 2 diabetes since 2015"] }, out: 3, kg: [68.3, 68.7], visit: ["Cardiology clinic", 3, 10] },
  { patient: { ...old("john"), phone: "555-0102", history: ["Heart attack in 2021, one stent"] }, out: 3, kg: [92.1, 91.8, 91.9], visit: ["Heart failure nurse clinic", 4, 14.5], today: { minutesAgo: 65 } },
  { patient: { ...old("lito"), phone: "555-0103", history: ["High blood pressure since 2012", "Gout"] }, out: 2, kg: [61.6], visit: ["Cardiology clinic", 5, 9] },
  {
    patient: person("rosa", "Rosa Lim", 69, "en", "Heart failure, admitted for shortness of breath", 58.2, "555-0104", ["Knee arthritis", "High blood pressure since 2016"]),
    out: 5, kg: [58.3, 58.2, 58.4, 58.3, 58.4], visit: ["Cardiology clinic", 2, 11],
    today: { minutesAgo: 48, words: "My knee is sore after the stairs. Can I take ibuprofen with my other pills?" },
  },
  {
    patient: person("teresa", "Teresa Cruz", 78, "tl", "Heart failure, admitted for leg swelling", 63.0, "555-0105", ["Irregular heartbeat since 2019", "High blood pressure since 2005"]),
    out: 6, kg: [63.2, 63.5, 63.9, 64.3, 64.6, 65.1], visit: ["Cardiology clinic", 1, 13],
    today: { minutesAgo: 22, answers: { ankleSwelling: "worse" }, words: "Mas namamaga po ang mga paa ko kaysa kahapon. Hindi ko na maisuot ang sapatos ko." },
  },
  { patient: person("amir", "Amir Hassan", 63, "en", "Heart failure, admitted for fluid overload", 81.4, "555-0106", ["High cholesterol"]), out: 8, kg: [81.5, 81.3, 81.4, 81.2, 81.3, 81.4, 81.2, 81.3], visit: ["Cardiology clinic", 1, 10], today: { minutesAgo: 95 } },
  { patient: person("walter", "Walter Brooks", 81, "en", "Heart failure, admitted for shortness of breath", 74.5, "555-0107", ["Lung disease (COPD) since 2014"]), out: 10, kg: [74.6, 74.5, 74.7, 74.6, 74.4, 74.5, 74.5, 74.6, 74.4, 74.5], visit: ["Heart failure nurse clinic", 6, 9.5], today: { minutesAgo: 80 } },
  {
    patient: person("grace", "Grace Okafor", 70, "en", "Heart failure, admitted for fluid overload", 70.5, "555-0108", ["High blood pressure since 2010"]),
    out: 4, kg: [70.6, 71.8, 71.2, 70.9], visit: ["Cardiology clinic", 2, 15], today: { minutesAgo: 110 },
    scare: { day: 2, note: "Call Grace: spoke with the patient. She had missed two water pills because the pharmacy ran out. Her son collected them the same evening." },
  },
];

const isoDay = (t: number) => {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const when = (t: number) => new Date(t).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

/** The replies below were drafted by the real agent for these exact check-ins and saved, so the sample opens without waiting. */
const saved = (id: string) => (DRAFTS as unknown as Record<string, Pick<CheckIn, "answers" | "draftReply" | "nurseSummary" | "labelSources"> | undefined>)[id];

export function seedCare(now: number): Care {
  const at = (inDays: number, hour: number) => midnight(now) + inDays * DAY + hour * 3_600_000;
  const patients = WARD.map(({ patient, out, visit: [place, d, h] }) => ({ ...patient, dischargeDate: isoDay(now - out * DAY), nextAppointment: `${place}, ${when(at(d, h))}` }));
  const none = () => Object.fromEntries(patients.map((p) => [p.id, []]));
  let c: Care = { v: 1, offset: 0, patients, chats: none(), companion: none(), items: [], tasks: [], notes: [], seen: {} };

  const days = Math.max(...WARD.map((w) => w.out));
  for (let back = days; back >= 0; back--) {
    for (const [n, w] of WARD.entries()) {
      const p = patients[n];
      const day = w.out - back;
      if (day < 1 || (back === 0 && !w.today)) continue;
      const t = back === 0 ? now - w.today!.minutesAgo * 60_000 : at(-back, 8) + n * 7 * 60_000;
      const weightKg = w.kg[day - 1];
      if (weightKg === undefined) continue;
      const told: Partial<NonNullable<Sample["today"]>> = back === 0 ? w.today! : {};
      const answers: Answers = { ...EMPTY_ANSWERS, weightKg, breathlessLyingDown: false, breathlessAtRest: false, ankleSwelling: "same", chestPain: false, fainted: false, dizziness: false, ...told.answers };
      const words = told.words ?? "";
      let item: Item = { ...formItem(c, p, words && p.id === "rosa" ? { ...answers, medQuestion: "Can she take ibuprofen with her other medicines?" } : answers, words, t), draft: undefined };
      const read = back === 0 ? saved(p.id) : undefined;
      item = { ...item, checkIn: { ...item.checkIn, draftReply: read?.draftReply ?? thanks(p), nurseSummary: read?.nurseSummary ?? "", labelSources: read?.labelSources ?? [] } };
      c = addItem(c, item);
      if (back === 0) continue;
      const scare = w.scare?.day === day;
      c = {
        ...c,
        items: c.items.map((i) => (i.key === item.key ? { ...i, closed: { at: t + 30 * 60_000, how: scare ? "Nurse called" : "Reply sent" }, checkIn: { ...i.checkIn, status: "approved" } } : i)),
        chats: scare ? c.chats : { ...c.chats, [p.id]: [...c.chats[p.id], { from: "nurse", text: thanks(p), day, at: t + 30 * 60_000 }] },
        notes: scare ? [...c.notes, { id: uid(), patientId: p.id, at: t + 40 * 60_000, by: NURSE, text: w.scare!.note }] : c.notes,
      };
    }
  }
  c = markMissed(c, patients.find((p) => p.id === "lito")!, now - 35 * 60_000);
  const weekday = (inDays: number, hour: number) => at(inDays + ([1, 0, 0, 0, 0, 0, 2][new Date(at(inDays, 12)).getDay()]), hour);
  const half = (ms: number) => Math.ceil(ms / 1_800_000) * 1_800_000;
  const task = (patientId: string, kind: Task["kind"], title: string, due: number): Task => ({ id: uid(), patientId, kind, title, due });
  c.tasks = [
    task("walter", "call", "Call Walter", half(now + 80 * 60_000)),
    task("grace", "task", "Ask the pharmacy for a 30-day supply", new Date(now).getHours() < 16 ? half(now + 150 * 60_000) : at(1, 9.5)),
    ...WARD.map(({ patient, visit: [place, d, h] }) => task(patient.id, "visit", place, at(d, h))),
    ...WARD.flatMap(({ patient, out }, n) => [task(patient.id, "visit", "Blood test", weekday(14 - out, 8.5 + n / 4)), task(patient.id, "visit", "30-day clinic check", weekday(30 - out, 9 + n / 2))]),
  ];
  // messages from before today have been read
  return { ...c, seen: Object.fromEntries(patients.map((p) => [p.id, c.chats[p.id].length])) };
}

const DRIFT: Record<string, number> = { john: -0.1, rosa: 0.1, amir: 0.1, walter: -0.1, grace: -0.2 };

/** Moves the demo clock to tomorrow morning. Sample patients check in by themselves; `played` is the one answered by hand. */
export function nextDay(c: Care, real: number, played: string): Care {
  const before = real + c.offset * DAY;
  const now = before + DAY;
  let out: Care = { ...c, offset: c.offset + 1 };
  for (const p of c.patients) {
    const today = c.items.some((i) => i.checkIn.patientId === p.id && i.checkIn.day === dayOf(p, before) && i.via !== "chat" && i.via !== "camera");
    if (!today) out = markMissed(out, p, before);
    if (p.id === played || p.id.startsWith("fhir-")) continue;
    if (p.id === "lito") {
      out = markMissed(out, p, now - 10 * 60_000);
      continue;
    }
    const readings = c.items.filter((i) => i.checkIn.patientId === p.id && i.checkIn.answers.weightKg !== null);
    const last = readings.at(-1)?.checkIn.answers.weightKg ?? p.baselineWeightKg;
    const helped = !openCall(c, p.id) && !readings.some((i) => !i.closed && i.checkIn.risk.level === "red");
    const step = p.id === "teresa" ? (helped ? -0.9 : 0.4) : (DRIFT[p.id] ?? 0);
    const calm: Answers = { ...EMPTY_ANSWERS, weightKg: Math.round((last + step) * 10) / 10, breathlessLyingDown: false, breathlessAtRest: false, ankleSwelling: p.id === "teresa" && !helped ? "worse" : "same", chestPain: false, fainted: false, dizziness: false };
    const item = formItem(out, p, calm, "", now - 20 * 60_000);
    out = addItem(out, { ...item, draft: undefined, checkIn: { ...item.checkIn, draftReply: thanks(p) } });
  }
  return out;
}
