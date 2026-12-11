import { EMPTY_ANSWERS, NO_REPLY } from "./seed";
import type { CheckIn, Patient } from "./types";

export type WeightPoint = { day: number; kg: number };

/** Daily weights for one patient, starting at the discharge weight. Later readings on the same day win. */
export function weightSeries(patient: Patient, items: CheckIn[]): WeightPoint[] {
  const byDay = new Map<number, number>([[0, patient.baselineWeightKg]]);
  for (const c of items) {
    if (c.patientId === patient.id && c.answers.weightKg != null) byDay.set(c.day, c.answers.weightKg);
  }
  return [...byDay].map(([day, kg]) => ({ day, kg })).sort((a, b) => a.day - b.day);
}

/** Queue item for a patient who did not answer the day's check-in. Silence twice in a row is red. */
export function missedCheckIn(patient: Patient, day: number, items: CheckIn[]): CheckIn {
  const missedYesterday = items.some((c) => c.patientId === patient.id && c.day === day - 1 && c.risk.reasons.some((r) => r.startsWith("No reply")));
  const first = patient.name.split(" ")[0];
  return {
    patientId: patient.id,
    day,
    answers: EMPTY_ANSWERS,
    risk: missedYesterday
      ? { level: "red", emergency: false, reasons: ["No reply for 2 days in a row"] }
      : { level: "amber", emergency: false, reasons: ["No reply to today's check-in"] },
    draftReply: (NO_REPLY[patient.language] ?? NO_REPLY.en)(first),
    nurseSummary: missedYesterday
      ? `${first} has not answered check-ins for 2 days. Silence after discharge can mean they are unwell. Call today.`
      : `${first} has not answered today's check-in. A gentle follow-up message is drafted.`,
    labelSources: [],
    status: "pending",
  };
}
