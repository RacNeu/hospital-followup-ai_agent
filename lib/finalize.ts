import { assessRisk } from "./rules";
import { EMERGENCY } from "./seed";
import type { Answers, CheckIn, Patient } from "./types";

export type AgentOutput = { answers: Answers; draftReply: string; nurseSummary: string };

/** Turns the model's output into a queue item. Risk comes from rules; emergencies get the fixed template. */
export function finalizeCheckIn(
  patient: Patient,
  day: number,
  out: AgentOutput,
  prevWeightKg: number | null,
  labelSources: CheckIn["labelSources"],
): CheckIn {
  const risk = assessRisk(patient, out.answers, prevWeightKg);
  return {
    patientId: patient.id,
    day,
    answers: out.answers,
    risk,
    draftReply: risk.emergency ? (EMERGENCY[patient.language] ?? EMERGENCY.en) : out.draftReply,
    nurseSummary: out.nurseSummary,
    labelSources,
    status: risk.emergency ? "escalated" : "pending",
  };
}
