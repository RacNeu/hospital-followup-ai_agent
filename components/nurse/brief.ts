import { firstName, type Care, type Row } from "@/lib/care";

const HOUR = 3_600_000;
export function shiftOf(now: number) {
  const h = new Date(now).getHours();
  const hello = h < 5 ? "Good evening" : h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
  return { hello, name: h >= 7 && h < 15 ? "Day shift, 7:00 to 15:00" : h >= 15 && h < 23 ? "Evening shift, 15:00 to 23:00" : "Night shift, 23:00 to 7:00" };
}

const WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"];
const people = (n: number) => `${WORDS[n] ?? n} ${n === 1 ? "patient" : "patients"}`;

/** Pip's summary of the shift. Counted from the record, not written by the AI, so it cannot invent anything. */
export function briefing(rows: Row[], now: number): { text: string; first?: Row } {
  const urgent = rows.filter((r) => r.state === "urgent");
  const review = rows.filter((r) => r.state === "review");
  const waiting = rows.filter((r) => r.state === "waiting");
  const next = rows.filter((r) => r.call && r.call.due > now - HOUR).sort((a, b) => a.call!.due - b.call!.due)[0];
  const first = urgent[0] ?? review[0];
  if (!first) {
    const call = next ? ` Your next call is with ${firstName(next.patient)}.` : "";
    return { text: `No open alerts.${call}${waiting.length ? ` ${people(waiting.length)} ${waiting.length === 1 ? "has" : "have"} not checked in yet today.` : ""}` };
  }
  const parts = [
    urgent.length ? `${people(urgent.length)} ${urgent.length === 1 ? "needs" : "need"} a call today.` : "Nobody needs an urgent call right now.",
    review.length ? `${people(review.length)} ${review.length === 1 ? "is" : "are"} waiting for a reply.` : "",
    `${firstName(first.patient)} comes first: ${first.reasons.map((r) => r[0].toLowerCase() + r.slice(1)).join(", ")}.`,
  ];
  return { text: parts.filter(Boolean).join(" "), first };
}

/** What happened, newest first. */
export function activity(care: Care, now: number) {
  const patient = (id: string) => care.patients.find((p) => p.id === id)!;
  const VIA = { form: "checked in", message: "sent a message", chat: "sent a message", camera: "had a possible fall", missed: "did not reply" } as const;
  return [
    ...care.items.map((i) => ({ key: i.key, at: i.at, patient: patient(i.checkIn.patientId), what: `${VIA[i.via]}${i.checkIn.risk.level === "red" ? ", urgent" : ""}` })),
    ...care.items.filter((i) => i.closed && i.checkIn.risk.level !== "green").map((i) => ({ key: `${i.key}c`, at: i.closed!.at, patient: patient(i.checkIn.patientId), what: `settled: ${i.closed!.how.toLowerCase()}` })),
    ...care.tasks.filter((t) => t.done && t.kind !== "call").map((t) => ({ key: t.id, at: t.done!.at, patient: patient(t.patientId), what: `done: ${t.title.toLowerCase()}` })),
  ]
    .filter((a) => a.at <= now + 60_000) // the clock on screen can be half a minute behind
    .sort((a, b) => b.at - a.at);
}
