import { google } from "@ai-sdk/google";
import { generateText, isStepCount, Output, tool } from "ai";
import { z } from "zod";
import { lookupLabel } from "./fda";
import { finalizeCheckIn } from "./finalize";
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
  missedMeds: z.array(z.string()).describe("Names of medicines the patient says they missed"),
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
Medicines: ${p.meds.map((m) => `${m.name} ${m.dose} ${m.schedule}`).join("; ")}.
Patient's language: ${lang}.

Tasks:
1. Extract the patient's answers for TODAY ONLY from their latest message. Never guess: anything not stated is null (missedMeds: []).
2. If they ask about a medicine (including one not on their list), call lookupDrugLabel for it and base your answer only on the label text. Mention it comes from the official FDA label and that the nurse will confirm.
3. draftReply: in ${lang}, warm and plain, at most 3 sentences, always the respectful form of address for an older adult (e.g. "usted" in Spanish, "po" in Tagalog), consistently. Do not diagnose, change doses, or give advice beyond their discharge plan. If something is concerning, say the nurse will contact them today.
4. nurseSummary: English, at most 2 sentences, facts only (weight, symptoms, missed meds, questions).`;
}

export async function runCheckIn(
  patient: Patient,
  day: number,
  patientText: string,
  history: ChatMsg[],
  prevWeightKg: number | null,
): Promise<CheckIn> {
  const labelSources: CheckIn["labelSources"] = [];
  const { output } = await generateText({
    model: google(process.env.GEMINI_MODEL ?? "gemini-3.5-flash-lite"),
    system: systemPrompt(patient),
    messages: [
      // shortcut: last 12 messages only, enough context for a demo conversation
      ...history.slice(-12).map((m) => ({
        role: m.from === "patient" ? ("user" as const) : ("assistant" as const),
        content: `[day ${m.day}, ${m.from}] ${m.text}`,
      })),
      { role: "user" as const, content: `[day ${day}, patient] ${patientText}` },
    ],
    tools: {
      lookupDrugLabel: tool({
        description: "Look up the official FDA drug label (interactions and warnings) for a medicine by generic or brand name.",
        inputSchema: z.object({ drug: z.string() }),
        execute: async ({ drug }) => {
          const label = await lookupLabel(drug);
          if (label) labelSources.push({ drug: label.drug, url: label.url });
          return label ?? { notFound: true, note: "No FDA label found. Tell the patient the nurse will check." };
        },
      }),
    },
    stopWhen: isStepCount(4),
    // extraction + a short reply needs little reasoning; risk is decided by rules, not the model
    providerOptions: { google: { thinkingConfig: { thinkingLevel: "low" } } },
    output: Output.object({ schema: OutputSchema }),
  });
  return finalizeCheckIn(patient, day, output, prevWeightKg, labelSources);
}
