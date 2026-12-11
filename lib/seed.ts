import type { Med, Patient } from "./types";

// Synthetic demo patients only.
const hfMeds: Med[] = [
  { name: "furosemide", dose: "40 mg", schedule: "every morning", isDiuretic: true },
  { name: "lisinopril", dose: "10 mg", schedule: "every morning", isDiuretic: false },
  { name: "metoprolol succinate", dose: "50 mg", schedule: "every evening", isDiuretic: false },
];

export const seedPatients: Patient[] = [
  {
    id: "maria",
    name: "María García",
    age: 74,
    language: "es",
    dischargeDate: "2026-12-10",
    diagnosis: "Heart failure (HFrEF), admitted for fluid overload",
    baselineWeightKg: 68.0,
    meds: hfMeds,
    script: {
      1: "68,3 kg esta mañana. Me siento bien, tomé todas mis pastillas.",
      2: "68,7 kg. Un poco cansada, pero bien.",
      3: "70,0 kilos. Me cuesta respirar cuando me acuesto y tengo los tobillos más hinchados. Ayer olvidé la pastilla del agua.",
      4: "69,2 kg. La enfermera me llamó y ya tomé la pastilla. Respiro un poco mejor.",
    },
  },
  {
    id: "john",
    name: "John Davis",
    age: 66,
    language: "en",
    dischargeDate: "2026-12-10",
    diagnosis: "Heart failure, admitted for shortness of breath",
    baselineWeightKg: 92.0,
    meds: hfMeds,
    script: {
      1: "92.1 kg. Feeling fine, took everything.",
      2: "91.8 this morning. Good, walked to the mailbox and back.",
      3: "91.9. All good here.",
      4: "92.0 kg. I had some chest pain this morning when I climbed the stairs, it's still a bit there.",
    },
  },
  {
    id: "lito",
    name: "Lito Santos",
    age: 71,
    language: "tl",
    dischargeDate: "2026-12-11",
    diagnosis: "Heart failure, admitted for leg swelling",
    baselineWeightKg: 61.5,
    meds: hfMeds,
    script: {
      1: "61.6 kg. Okay naman ako, nainom ko lahat ng gamot.",
      2: "61.7 kg. Masakit ang tuhod ko. Puwede ba akong uminom ng ibuprofen kasabay ng mga gamot ko?",
      4: "61.5 kg. Mabuti ang pakiramdam ko.",
    },
  },
];

export const LANGUAGE_NAMES: Record<string, string> = { en: "English", es: "Spanish", tl: "Tagalog" };

export const QUESTIONS: Record<string, (name: string) => string> = {
  en: (n) =>
    `Good morning ${n}! Daily check-in: 1) What is your weight this morning? 2) Any trouble breathing, especially lying down? 3) Are your ankles more swollen? 4) Did you take all your medicines? Anything else worrying you?`,
  es: (n) =>
    `¡Buenos días ${n}! Control diario: 1) ¿Cuánto pesa esta mañana? 2) ¿Le cuesta respirar, sobre todo acostada? 3) ¿Tiene los tobillos más hinchados? 4) ¿Tomó todas sus medicinas? ¿Algo más le preocupa?`,
  tl: (n) =>
    `Magandang umaga ${n}! Araw-araw na check-in: 1) Ano ang timbang mo ngayong umaga? 2) Nahihirapan ka bang huminga, lalo na kapag nakahiga? 3) Mas namamaga ba ang bukung-bukong mo? 4) Nainom mo ba lahat ng gamot mo? May iba ka pa bang inaalala?`,
};

export function dailyQuestion(patient: Patient): string {
  const first = patient.name.split(" ")[0];
  return (QUESTIONS[patient.language] ?? QUESTIONS.en)(first);
}

// Fixed text, never LLM-generated. Shown immediately on emergency signs.
export const EMERGENCY: Record<string, string> = {
  en: "Your answers may mean you need help now. Call emergency services (911) or go to the nearest emergency department. Your care team has been alerted.",
  es: "Sus respuestas pueden indicar que necesita ayuda ahora. Llame a emergencias (911) o vaya al servicio de urgencias más cercano. Su equipo de atención ha sido avisado.",
  tl: "Maaaring kailangan mo ng tulong ngayon. Tumawag sa emergency (911) o pumunta sa pinakamalapit na emergency room. Naabisuhan na ang iyong care team.",
};

// Fixed text shown to the patient when the home camera detects a possible fall.
export const FALL_MESSAGE: Record<string, string> = {
  en: "We noticed a possible fall. Your care team has been alerted and will call you now. If you are hurt, call emergency services (911).",
  es: "Notamos una posible caída. Su equipo de atención ha sido avisado y le llamará ahora. Si se lastimó, llame a emergencias (911).",
  tl: "Napansin namin na posibleng natumba ka. Naabisuhan na ang iyong care team at tatawagan ka nila ngayon. Kung nasaktan ka, tumawag sa emergency (911).",
};

export const EMPTY_ANSWERS = {
  weightKg: null, breathlessLyingDown: null, breathlessAtRest: null, ankleSwelling: null, chestPain: null,
  fainted: null, dizziness: null, missedMeds: [], medQuestion: null, otherConcerns: null,
} satisfies import("./types").Answers;

// Fixed follow-up when a patient has not replied to the day's check-in.
export const NO_REPLY: Record<string, (first: string) => string> = {
  en: (n) => `Hi ${n}, we didn't hear from you today. Could you send your weight and how you're feeling? If it's easier, your nurse can call you.`,
  es: (n) => `Hola ${n}, hoy no supimos de usted. ¿Puede enviarnos su peso y cómo se siente? Si le resulta más fácil, su enfermera puede llamarle.`,
  tl: (n) => `Hi ${n}, hindi ka namin narinig ngayong araw. Puwede mo bang ipadala ang timbang mo at kung ano ang pakiramdam mo? Kung mas madali, tatawagan ka ng nars mo.`,
};
