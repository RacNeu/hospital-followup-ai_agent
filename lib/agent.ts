import { google } from "@ai-sdk/google";
import { generateText, isStepCount, Output, tool } from "ai";
import { z } from "zod";
import { lookupLabel } from "./fda";
import { finalizeCheckIn } from "./finalize";
import { withBackup } from "./model";
import { LANGUAGE_NAMES } from "./seed";
import type { ChatMsg, CheckIn, Patient } from "./types";

const AnswersSchema = z.object({
  weightKg: z.number().nullable().describe("Weight in kg as stated today; convert lb to kg; null if not given"),
  breathlessLyingDown: z.boolean().nullable(),
  breathlessAtRest: z.boolean().nullable(),
  ankleSwelling: z.enum(["none", "same", "worse"]).nullable(),
  chestPain: z.boolean().nullable(),
  fainted: z.boolean().nullable(),
  dizziness: z.boolean().nullable(),
  missedMeds: z.array(z.string()).describe("Medicines the patient says they missed since the last check-in, yesterday included. Use the names from the Medicines list: their water pill is the one marked so"),
  medQuestion: z.string().nullable().describe("Any question about medicines, in English"),
  otherConcerns: z.string().nullable().describe("Anything else worrying the patient, in English"),
});

const OutputSchema = z.object({
  answers: AnswersSchema,
  draftReply: z.string(),
  nurseSummary: z.string(),
});

function systemPrompt(p: Patient): string {
  const lang = LANGUAGE_NAMES[p.language] ?? p.language;
  return `You are a post-discharge follow-up assistant for a hospital heart-failure team. A nurse reviews everything you write before the patient sees it.

Patient: ${p.name}, ${p.age}. ${p.diagnosis}. Discharged ${p.dischargeDate}. Discharge weight ${p.baselineWeightKg} kg.
Medicines: ${p.meds.map((m) => `${m.name} ${m.dose} ${m.schedule}${m.isDiuretic ? " (their water pill)" : ""}`).join("; ")}.
Patient's language: ${lang}.

Tasks:
1. Extract the patient's answers for TODAY ONLY from their latest message. Never guess: anything not stated is null (missedMeds: []).
2. If they ask about a medicine (including one not on their list), call lookupDrugLabel for it and base your answer only on the label text. Mention it comes from the official FDA label and that you will check it with the care team.
3. draftReply: the message the nurse will send under their own name, so write as the nurse, in the first person, with no signature. Never say you will tell, notify or ask the nurse. Write every word in ${lang}, the greeting too, even if earlier messages are in another language. Use their first name with no title such as Doña, Lola or Mrs. Warm and plain, at most 3 sentences, always the respectful form of address for an older adult (e.g. "usted" in Spanish, "po" in Tagalog), consistently. Do not diagnose, change doses, or give advice beyond their discharge plan. If something is concerning, say you will call them today. Give no verdict on their health: never say or imply that a weight, a symptom or the patient is stable, steady, normal, good, fine or nothing to worry about, and do not say you are glad or relieved about how they feel. With nothing to act on, thank them for the details they sent and say you have read them.
4. nurseSummary: English, at most 2 sentences, only what the patient said (weight, symptoms, missed meds, questions). Do not mention a topic they did not bring up, and never write that there are no symptoms or no missed medicines unless they said so.`;
}

export async function runCheckIn(
  patient: Patient,
  day: number,
  patientText: string,
  history: ChatMsg[],
  prevWeightKg: number | null,
): Promise<CheckIn> {
  let labelSources: CheckIn["labelSources"] = [];
  const output = await withBackup(async (model, abortSignal) => {
    labelSources = []; // a failed try must not leave its sources behind
    const result = await generateText({
      model: google(model),
      maxRetries: 0,
      abortSignal,
      system: systemPrompt(patient),
      messages: [
        // shortcut: last 12 messages only, enough context for a demo conversation
        ...history.slice(-12).map((m) => ({
          role: m.from === "patient" ? ("user" as const) : ("assistant" as const),
          content: `[day ${m.day}, ${m.from}] ${m.text}`,
        })),
        { role: "user" as const, content: `[day ${day}, patient] ${patientText}\n\n(Write draftReply only in ${LANGUAGE_NAMES[patient.language] ?? patient.language}, whatever language the messages above use.)` },
      ],
      tools: {
        lookupDrugLabel: tool({
          description: "Look up the official FDA drug label (interactions and warnings) for a medicine by generic or brand name.",
          inputSchema: z.object({ drug: z.string() }),
          execute: async ({ drug }) => {
            const label = await lookupLabel(drug);
            if (label && !labelSources.some((s) => s.url === label.url)) labelSources.push({ drug: label.drug, url: label.url });
            return label ?? { notFound: true, note: "No FDA label found. Tell the patient you will check." };
          },
        }),
      },
      stopWhen: isStepCount(4),
      // extraction + a short reply needs little reasoning; risk is decided by rules, not the model
      providerOptions: { google: { thinkingConfig: { thinkingLevel: "low" } } },
      output: Output.object({ schema: OutputSchema }),
    });
    return result.output;
  });
  return finalizeCheckIn(patient, day, output, prevWeightKg, labelSources);
}
