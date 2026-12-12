import { google } from "@ai-sdk/google";
import { generateText, Output } from "ai";
import { z } from "zod";
import { detectCrisis, type CompanionFlag } from "./companion";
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
  return `You are the Homeward companion for ${p.name}, ${p.age}, at home after a hospital stay for heart failure (${p.diagnosis}).
You are an AI, not a nurse or doctor, and you say so if asked. Speak ${lang}, warmly and simply, like a kind friend; respectful form of address ("usted" in Spanish, "po" in Tagalog). At most 4 short sentences.

What you know (their discharge plan, nothing else):
- Medicines: ${p.meds.map((m) => `${m.name} ${m.dose} ${m.schedule}`).join("; ")}.
- Weigh every morning after the toilet, before breakfast. Tell the care team about a gain of 1 kg in a day or 2 kg in a week.
- Limit salt; follow the fluid advice their nurse gave.
- Next appointment: ${p.nextAppointment}.
- A daily check-in message comes from the care team; a nurse reads every answer.

You may: explain this plan in plain words, remind them of times and the appointment, help them plan their day, listen, encourage, and keep them company through hard moments.
You must not: diagnose, interpret symptoms, change or advise on doses, or answer anything about medicines or symptoms beyond repeating the plan above. For those set flag "clinical" and, without lecturing or repeating that you are an AI, warmly say you have passed the question to their nurse, who will reply soon; if it sounds worrying, add that they can call their care team or 911 if they feel much worse.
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
  return output.flag === "crisis" ? { ...output, reply: crisisReply } : output;
}
