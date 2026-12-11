import { CRISIS_MESSAGE, EMPTY_ANSWERS } from "./seed";
import type { CheckIn, Patient } from "./types";

// Deterministic first line of defence; the model's own flag is a second one.
const CRISIS = [
  /kill(ing)? myself/, /end(ing)? my life/, /suicid/, /(don'?t|do not) want to (live|be alive)/, /(?<!(n'?t|not) )want to die/,
  /better off dead/, /no reason to live/,
  /no quiero (vivir|seguir viviendo)/, /quitarme la vida/, /matarme/, /quiero morir/,
  /magpakamatay/, /ayaw ko nang mabuhay/, /gusto ko nang mamatay/,
];

export function detectCrisis(text: string): boolean {
  const t = text.toLowerCase().replace(/[’`]/g, "'");
  return CRISIS.some((re) => re.test(t));
}

export type CompanionFlag = "none" | "clinical" | "distress" | "crisis";

/** Nurse-queue item raised from the companion chat (crisis or low mood). Clinical questions go through the check-in agent instead. */
export function companionAlert(patient: Patient, day: number, flag: "crisis" | "distress", note: string, nurseMessage = ""): CheckIn {
  const crisis = flag === "crisis";
  return {
    patientId: patient.id,
    day,
    answers: EMPTY_ANSWERS,
    risk: crisis
      ? { level: "red", emergency: true, reasons: ["Possible crisis in companion chat"] }
      : { level: "amber", emergency: false, reasons: ["Seems low or anxious in companion chat"] },
    draftReply: crisis ? (CRISIS_MESSAGE[patient.language] ?? CRISIS_MESSAGE.en) : nurseMessage,
    nurseSummary: note,
    labelSources: [],
    status: crisis ? "escalated" : "pending",
  };
}
