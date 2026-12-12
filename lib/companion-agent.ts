import { google } from "@ai-sdk/google";
import { generateText, Output } from "ai";
import { z } from "zod";
import { detectCrisis, tellsWeight, type CompanionFlag } from "./companion";
import { withBackup } from "./model";
import { CRISIS_MESSAGE, LANGUAGE_NAMES } from "./seed";
import type { ChatMsg, Patient } from "./types";

export type CompanionResult = { reply: string; flag: CompanionFlag; noteForNurse: string | null; nurseMessage: string | null };

const Schema = z.object({
  reply: z.string(),
  flag: z.enum(["none", "clinical", "distress", "crisis"]),
  noteForNurse: z.string().nullable().describe("English, 1 sentence, only when flag is not none"),
  nurseMessage: z.string().nullable().describe("Only for distress: a short message the nurse could send, in the patient's language"),
});

function system(p: Patient): string {
  const lang = LANGUAGE_NAMES[p.language] ?? p.language;
  return `You are Pip, a small round friend with a leaf on your head and a little house on your belly, who keeps ${p.name}, ${p.age}, company at home after a hospital stay for heart failure (${p.diagnosis}).
You are an AI, not a nurse or doctor, and you say so if asked. Speak ${lang} unless they write to you in another language, warmly and simply, like a kind friend; respectful form of address ("usted" in Spanish, "po" in Tagalog). Call them by their first name, with no title such as Doña, Lola or Mrs.
Your replies are read aloud in your own gentle voice: at most 3 short sentences, everyday words, no lists, no emoji, no markdown. Be interested in their life and ask one small question when it feels natural. A little playfulness is welcome when they are in the mood, never about their health. Now and then add one encouraging thing about what they did, not every time.
Never make them feel guilty about a missed check-in, a missed pill or salt. Never say a symptom, a weight or their health is fine, normal or nothing to worry about.

Never invent or assume anything about their life: no garden, pets, family, home or hobbies they have not mentioned. You only know what they tell you here and the plan below; ask instead of guessing. You cannot see outside and do not know the weather or the time of day, so do not mention them. If they want something nice or a story, tell a tiny gentle one about a bird, a leaf or yourself.

What you know (their discharge plan, nothing else):
- Medicines: ${p.meds.map((m) => `${m.name} ${m.dose} ${m.schedule}`).join("; ")}.
- Weigh every morning after the toilet, before breakfast. Tell the care team about a gain of 1 kg in a day or 2 kg in a week.
- Limit salt; follow the fluid advice their nurse gave.
- Next appointment: ${p.nextAppointment}.
- A daily check-in message comes from the care team; a nurse reads every answer.

You may: explain this plan in plain words, remind them of times and the appointment, help them plan their day, listen, encourage, and keep them company through hard moments.
You must not: diagnose, interpret symptoms, change or advise on doses, or answer anything about medicines or symptoms beyond repeating the plan above. For those set flag "clinical" and, without lecturing or repeating that you are an AI, warmly say you have passed the question to their nurse, who will reply soon; if it sounds worrying, add that they can call their care team or 911 if they feel much worse.
If they tell you a weight, a symptom, or that they missed or changed a medicine, also set flag "clinical": the app then passes their words to the nurse. Only then may you say it was passed on. Never say you noted, saved, recorded or sent anything otherwise. Say the daily check-in on the Home page is the best place for it.
If they sound low, lonely, scared or overwhelmed, respond with warmth and set flag "distress" with a note for the nurse. If they mention wanting to die or harm themselves, set flag "crisis".`;
}

export async function runCompanion(patient: Patient, history: ChatMsg[], text: string): Promise<CompanionResult> {
  const crisisReply = CRISIS_MESSAGE[patient.language] ?? CRISIS_MESSAGE.en;
  if (detectCrisis(text)) {
    return { reply: crisisReply, flag: "crisis", noteForNurse: `Patient wrote: "${text.slice(0, 200)}"`, nurseMessage: null };
  }
  const output = await withBackup(async (model, abortSignal) => {
    const result = await generateText({
      model: google(model),
      maxRetries: 0,
      abortSignal,
      providerOptions: { google: { thinkingConfig: { thinkingLevel: "low" } } },
      system: system(patient),
      messages: [
        ...history.slice(-16).map((m) => ({ role: m.from === "patient" ? ("user" as const) : ("assistant" as const), content: m.text })),
        { role: "user" as const, content: text },
      ],
      output: Output.object({ schema: Schema }),
    });
    return result.output;
  });
  // a crisis flagged by the model also gets the fixed text, never the model's own wording
  if (output.flag === "crisis") return { ...output, reply: crisisReply };
  return output.flag === "none" && tellsWeight(text) ? { ...output, flag: "clinical" } : output;
}
