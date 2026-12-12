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
    nextAppointment: "Cardiology clinic, Wed Dec 16, 10:00",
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
    nextAppointment: "Heart failure nurse clinic, Thu Dec 17, 14:30",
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
    nextAppointment: "Cardiology clinic, Fri Dec 18, 09:00",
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

// Fixed crisis text. Never LLM-generated. 988 offers Spanish and interpreters for other languages.
export const CRISIS_MESSAGE: Record<string, string> = {
  en: "I'm really sorry you're feeling this way, and I'm glad you told me. You deserve support right now. Call or text 988 (Suicide & Crisis Lifeline) any time. If you are in danger, call 911. I've let your care team know so a nurse can reach out to you.",
  es: "Siento mucho que se sienta así, y me alegra que me lo haya dicho. Merece apoyo ahora mismo. Llame o envíe un mensaje al 988 (Línea de Prevención del Suicidio y Crisis, tiene ayuda en español) a cualquier hora. Si está en peligro, llame al 911. Avisé a su equipo de atención para que una enfermera se comunique con usted.",
  tl: "Pasensya na at ganito ang nararamdaman mo, at salamat na sinabi mo sa akin. Karapat-dapat kang matulungan ngayon. Tumawag o mag-text sa 988 (Suicide & Crisis Lifeline, may interpreter sa Tagalog) anumang oras. Kung nasa panganib ka, tumawag sa 911. Naabisuhan ko na ang iyong care team para makausap ka ng nars.",
};

export const COMPANION_GREETING: Record<string, (first: string) => string> = {
  en: (n) => `Hi ${n}, I'm your Homeward companion. I'm an AI, not a nurse or doctor. I can explain your discharge plan, remind you of your medicine times and next visit, or just keep you company. Medical questions go straight to your nurse.`,
  es: (n) => `Hola ${n}, soy su acompañante de Homeward. Soy una inteligencia artificial, no una enfermera ni un médico. Puedo explicarle su plan de alta, recordarle sus medicinas y su próxima cita, o simplemente acompañarle. Las preguntas médicas van directo a su enfermera.`,
  tl: (n) => `Hi ${n}, ako ang iyong Homeward companion. Isa akong AI, hindi nars o doktor. Kaya kong ipaliwanag ang discharge plan mo, ipaalala ang oras ng gamot at susunod na check-up, o samahan ka lang. Ang mga tanong medikal ay ipapasa ko sa nars mo.`,
};

// Fixed receipt, sent the moment a patient writes, so nobody is left wondering while a nurse reviews the reply.
export const RECEIVED: Record<string, string> = {
  en: "Thank you, we have your message. A nurse will check it and reply to you here. If you feel much worse, call 911 now.",
  es: "Gracias, recibimos su mensaje. Una enfermera lo revisará y le responderá aquí. Si se siente mucho peor, llame al 911 ahora.",
  tl: "Salamat, natanggap namin ang mensahe mo. Titingnan ito ng nars at sasagot siya dito. Kung lumalala ang pakiramdam mo, tumawag na sa 911.",
};

/** The approved version of a fixed safety message in another language, if there is one. */
export function fixedTranslation(text: string, to: string): string | undefined {
  return [EMERGENCY, FALL_MESSAGE, CRISIS_MESSAGE, RECEIVED].find((m) => Object.values(m).includes(text))?.[to];
}

/** First Telegram message. Always in English too: whoever plays the patient must understand that this is a demo. */
export const telegramWelcome = (patient: Patient) =>
  `This is the Homeward demo. You are now playing ${patient.name}, a made-up patient. Please do not send real health information. No medical staff read this chat: in a real emergency, call your local emergency number.\n\nAnswer the daily check-in by text or voice message.`;

// Fixed reply to a photo, a sticker or a voice message nobody could make out.
export const UNREADABLE: Record<string, string> = {
  en: "Sorry, we could not read that. Please send it again as text or a voice message.",
  es: "Lo sentimos, no pudimos leer eso. Envíelo de nuevo como texto o mensaje de voz.",
  tl: "Pasensya na, hindi namin nabasa iyon. Pakipadala ulit bilang text o voice message.",
};
