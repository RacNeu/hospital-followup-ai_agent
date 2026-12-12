// What Pip says aloud in the patient app. Recorded once in advance, so these never wait for the AI or use up its free limit.
// Pip thanks and encourages. Pip never says a reading or a symptom is fine, and never mentions a missed day.
export const LINES = {
  en: {
    hello: "Hello! I'm Pip. I'm so happy to see you.",
    ready: "Whenever you're ready, let's do today's check-in together.",
    weight: "First, what does the scale say this morning?",
    feel: "How is your body feeling today? Choose everything that fits.",
    meds: "Now your medicines. Did you take them all?",
    words: "Is there anything else you'd like to tell your nurse?",
    thanks: "Thank you for checking in. Your nurse can see your answers now.",
    booked: "Your nurse is going to call you. Keep your phone close. I'll wait with you.",
    cheer1: "One small step each day. I'm proud of you.",
    cheer2: "Thank you for taking care of yourself today.",
    cheer3: "I really like spending time with you.",
    cheer4: "You're not doing this alone. We're right here with you.",
  },
  es: {
    hello: "¡Hola! Soy Pip. Me alegra mucho verle.",
    ready: "Cuando quiera, hacemos juntos el control de hoy.",
    weight: "Primero, ¿qué dice la báscula esta mañana?",
    feel: "¿Cómo se siente su cuerpo hoy? Elija todo lo que corresponda.",
    meds: "Ahora sus medicinas. ¿Las tomó todas?",
    words: "¿Hay algo más que quiera contarle a su enfermera?",
    thanks: "Gracias por hacer su control. Su enfermera ya puede ver sus respuestas.",
    booked: "Su enfermera le va a llamar. Tenga el teléfono cerca. Yo espero con usted.",
    cheer1: "Un pasito cada día. Estoy orgulloso de usted.",
    cheer2: "Gracias por cuidarse hoy.",
    cheer3: "Me gusta mucho pasar tiempo con usted.",
    cheer4: "No tiene que hacerlo todo por su cuenta. Aquí estamos con usted.",
  },
  tl: {
    hello: "Kumusta po! Ako si Pip. Ang saya ko pong makita kayo.",
    ready: "Kapag handa na po kayo, sabay nating gawin ang check-in ngayong araw.",
    weight: "Una po, ano ang timbang ninyo ngayong umaga?",
    feel: "Kumusta po ang pakiramdam ng katawan ninyo? Piliin po lahat ng tugma.",
    meds: "Ngayon po, ang mga gamot ninyo. Nainom po ba ninyo lahat?",
    words: "May iba pa po ba kayong gustong sabihin sa inyong nars?",
    thanks: "Salamat po sa pag-check-in. Nakikita na po ng inyong nars ang mga sagot ninyo.",
    booked: "Tatawagan po kayo ng inyong nars. Pakitabi po ang telepono. Sasamahan ko po kayong maghintay.",
    cheer1: "Isang maliit na hakbang bawat araw. Ipinagmamalaki ko po kayo.",
    cheer2: "Salamat po sa pag-aalaga ninyo sa sarili ngayong araw.",
    cheer3: "Ang saya ko po kapag kasama kayo.",
    cheer4: "Hindi po kayo nag-iisa. Nandito lang po kami.",
  },
} as const;

export type PatientLang = keyof typeof LINES;
export type Line = keyof (typeof LINES)["en"];
export const CHEERS: Line[] = ["cheer1", "cheer2", "cheer3", "cheer4"];
