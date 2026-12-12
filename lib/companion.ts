import { CRISIS_MESSAGE, EMPTY_ANSWERS } from "./seed";
import type { Answers, CheckIn, Patient } from "./types";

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

// Plain statements of an emergency sign. Anything less clear goes to the nurse through the check-in agent.
const EMERGENCIES: [keyof Pick<Answers, "chestPain" | "breathlessAtRest" | "fainted">, RegExp][] = [
  ["chestPain", /chest pain|pain in my chest|chest (hurts|is hurting|feels tight)|tight(ness)? in my chest|dolor (en el|de) pecho|duele (mucho )?el pecho|(masakit|sumasakit|sakit|naninikip) (po )?(ang|sa|ng) (dibdib|aking dibdib)/g],
  ["breathlessAtRest", /(can't|cannot|can not) breathe|no puedo respirar|hindi (na )?(po )?(ako )?(po )?makahinga/g],
  ["fainted", /i (just )?(fainted|passed out)|me desmay[eé]|(hinimatay|nahimatay)/g],
];
const NEGATED = /(\b(no|not|never|without|don't have|any|sin|ni|no tengo|walang?|hindi)\s+(po\s+)?)$/;

/** Emergency signs in the patient's own words, or null. Works without the AI, so the fixed advice is on screen at once. */
export function detectEmergency(text: string): Partial<Answers> | null {
  const t = text.toLowerCase().replace(/[’`]/g, "'");
  const found = EMERGENCIES.filter(([, re]) => [...t.matchAll(re)].some((m) => !NEGATED.test(t.slice(0, m.index))));
  return found.length ? Object.fromEntries(found.map(([k]) => [k, true])) : null;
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

/** A weight told to Pip is a health reading, so it always goes to the nurse, whatever the AI made of it. */
export const tellsWeight = (text: string): boolean => /\d\s*(kgs?|kilos?|kilogram\w*|kilogramo\w*|lbs?|pounds?|libras?)\b/i.test(text);
