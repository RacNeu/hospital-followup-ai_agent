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
  tl: (n) => `Kumusta po, ${n}. Wala po kaming natanggap na sagot mula sa inyo ngayong araw. Puwede po ba ninyong ipadala ang timbang ninyo at kung ano ang pakiramdam ninyo? Kung mas madali, puwede po kayong tawagan ng inyong nars.`,
};

// Fixed crisis text. Never LLM-generated. 988 offers Spanish and interpreters for other languages.
export const CRISIS_MESSAGE: Record<string, string> = {
  en: "I'm really sorry you're feeling this way, and I'm glad you told me. You deserve support right now. Call or text 988 (Suicide & Crisis Lifeline) any time. If you are in danger, call 911. I've let your care team know so a nurse can reach out to you.",
  es: "Siento mucho que se sienta así, y me alegra que me lo haya dicho. Merece apoyo ahora mismo. Llame o envíe un mensaje al 988 (Línea de Prevención del Suicidio y Crisis, tiene ayuda en español) a cualquier hora. Si está en peligro, llame al 911. Avisé a su equipo de atención para que una enfermera se comunique con usted.",
  tl: "Pasensya na at ganito ang nararamdaman mo, at salamat na sinabi mo sa akin. Karapat-dapat kang matulungan ngayon. Tumawag o mag-text sa 988 (Suicide & Crisis Lifeline, may interpreter sa Tagalog) anumang oras. Kung nasa panganib ka, tumawag sa 911. Naabisuhan ko na ang iyong care team para makausap ka ng nars.",
};

export const COMPANION_GREETING: Record<string, (first: string) => string> = {
  en: (n) => `Hi ${n}, I'm Pip. I'm an AI friend, not a nurse or doctor. We can chat about your day, or I can remind you of your plan. Questions about symptoms or medicines go straight to your nurse.`,
  es: (n) => `Hola ${n}, soy Pip. Soy un amigo de inteligencia artificial, no una enfermera ni un médico. Podemos hablar de su día, o puedo recordarle su plan. Las preguntas sobre síntomas o medicinas van directo a su enfermera.`,
  tl: (n) => `Kumusta po ${n}, ako si Pip. Isa akong AI na kaibigan, hindi nars o doktor. Puwede po tayong magkuwentuhan, o ipaalala ko ang plano ninyo. Ang mga tanong tungkol sa sintomas o gamot ay diretso sa inyong nars.`,
};

// Fixed receipt, sent the moment a patient writes, so nobody is left wondering while a nurse reviews the reply.
export const RECEIVED: Record<string, string> = {
  en: "Thank you, we have your message. A nurse will check it and reply to you here. If you feel much worse, call 911 now.",
  es: "Gracias, recibimos su mensaje. Una enfermera lo revisará y le responderá aquí. Si se siente mucho peor, llame al 911 ahora.",
  tl: "Salamat, natanggap namin ang mensahe mo. Titingnan ito ng nars at sasagot siya dito. Kung lumalala ang pakiramdam mo, tumawag na sa 911.",
};

// The ready text for the daily check-in message a nurse sends to many patients at once.
export const HELLO: Record<string, string> = {
  en: "Hello, this is Ana, your nurse. How are you today?",
  es: "Hola, le saluda Ana, su enfermera. ¿Cómo está hoy?",
  tl: "Kumusta po, si Ana po ito, ang inyong nars. Kumusta po ang pakiramdam ninyo ngayon?",
};

/** Fixed text: sent when the nurse books a call. */
export const CALL_BOOKED: Record<string, (time: string) => string> = {
  en: (t) => `Ana, your nurse, will call you at ${t}. Please keep your phone close.`,
  es: (t) => `Ana, su enfermera, le llamará a las ${t}. Por favor, tenga el teléfono cerca.`,
  tl: (t) => `Tatawagan po kayo ni Ana, ang inyong nars, sa oras na ${t}. Pakitabi po ang inyong telepono.`,
};

// Fixed replies to a check-in with nothing to act on. None of them says the patient is well.
export const THANKS: Record<string, (first: string) => string>[] = [
  {
    en: (n) => `Thank you, ${n}. I have read today's answers. Talk to you tomorrow morning. Ana`,
    es: (n) => `Gracias, ${n}. Ya leí sus respuestas de hoy. Hablamos mañana por la mañana. Ana`,
    tl: (n) => `Salamat po, ${n}. Nabasa ko na po ang mga sagot ninyo ngayong araw. Bukas po ulit ng umaga. Ana`,
  },
  {
    en: (n) => `Your check-in reached me, ${n}, and I have read it. Thank you for taking the time. Ana`,
    es: (n) => `Recibí su control, ${n}, y ya lo leí. Gracias por tomarse el tiempo. Ana`,
    tl: (n) => `Natanggap ko po ang check-in ninyo, ${n}, at nabasa ko na po. Salamat po sa inyong oras. Ana`,
  },
  {
    en: (n) => `Thank you for checking in, ${n}. If something changes, write to me here. In an emergency, call 911. Ana`,
    es: (n) => `Gracias por hacer su control, ${n}. Si algo cambia, escríbame aquí. En una emergencia, llame al 911. Ana`,
    tl: (n) => `Salamat po sa pag-check-in, ${n}. Kung may magbago, sumulat po kayo sa akin dito. Kung emergency, tumawag po sa 911. Ana`,
  },
];

const exact = [EMERGENCY, FALL_MESSAGE, CRISIS_MESSAGE, RECEIVED, HELLO];
const filled = [NO_REPLY, CALL_BOOKED, ...THANKS]; // one blank each: a name or a time
/** The approved version of a fixed message in another language, if there is one. */
export function fixedTranslation(text: string, to: string): string | undefined {
  const same = exact.find((m) => Object.values(m).includes(text))?.[to];
  if (same) return same;
  for (const m of filled)
    for (const f of Object.values(m)) {
      const [a, b] = f("\0").split("\0");
      if (text.length > a.length + b.length && text.startsWith(a) && text.endsWith(b)) return m[to]?.(text.slice(a.length, text.length - b.length));
    }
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
