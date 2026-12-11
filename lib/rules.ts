import type { Answers, Patient, Risk } from "./types";

// Thresholds follow common heart-failure discharge instructions (report ~1 kg/day or ~2 kg/week gain).
const DAY_GAIN_KG = 1.0;
const TOTAL_GAIN_KG = 2.0;

const kg = (n: number) => `${n.toFixed(1)} kg`;

export function assessRisk(patient: Patient, a: Answers, prevWeightKg: number | null): Risk {
  const red: string[] = [];
  const amber: string[] = [];
  let emergency = false;

  if (a.chestPain) (emergency = true), red.push("Chest pain");
  if (a.breathlessAtRest) (emergency = true), red.push("Short of breath at rest");
  if (a.fainted) (emergency = true), red.push("Fainted");

  if (a.weightKg !== null) {
    const dayGain = prevWeightKg === null ? 0 : a.weightKg - prevWeightKg;
    const totalGain = a.weightKg - patient.baselineWeightKg;
    // round to avoid float noise like 1.1999999
    if (Math.round(dayGain * 10) / 10 >= DAY_GAIN_KG) red.push(`Weight up ${kg(dayGain)} since yesterday`);
    if (Math.round(totalGain * 10) / 10 >= TOTAL_GAIN_KG) red.push(`Weight up ${kg(totalGain)} since discharge`);
  }

  if (a.breathlessLyingDown) amber.push("Short of breath lying down");
  if (a.ankleSwelling === "worse") amber.push("Ankle swelling worse");
  if (a.dizziness) amber.push("Dizziness");
  const diuretics = patient.meds.filter((m) => m.isDiuretic).map((m) => m.name.toLowerCase());
  const missedDiuretic = a.missedMeds.find((m) => diuretics.some((d) => m.toLowerCase().includes(d)));
  if (missedDiuretic) amber.push(`Missed water pill (${missedDiuretic})`);

  // a medicine question needs a nurse's answer but is not a warning sign, so it never escalates to red
  const question = a.medQuestion ? ["Medicine question to answer"] : [];
  const reasons = [...red, ...amber, ...question];
  const level = red.length > 0 || amber.length >= 2 ? "red" : amber.length + question.length > 0 ? "amber" : "green";
  return { level, emergency, reasons };
}
