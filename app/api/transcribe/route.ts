import { google } from "@ai-sdk/google";
import { generateText } from "ai";
import { LANGUAGE_NAMES } from "@/lib/seed";

const MAX_BYTES = 4 * 1024 * 1024; // under Vercel's 4.5 MB request body limit

/** Voice reply → text in the patient's own language. The text then goes through the normal check-in. */
export async function POST(req: Request) {
  const form = await req.formData().catch(() => null);
  const audio = form?.get("audio");
  const language = String(form?.get("language") ?? "en");
  if (!(audio instanceof Blob) || audio.size === 0) {
    return Response.json({ error: "No recording received" }, { status: 400 });
  }
  if (audio.size > MAX_BYTES) {
    return Response.json({ error: "Recording is too long. Keep voice replies under about 2 minutes." }, { status: 413 });
  }
  if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    return Response.json({ error: "Server is missing GOOGLE_GENERATIVE_AI_API_KEY" }, { status: 500 });
  }
  try {
    const { text } = await generateText({
      model: google(process.env.GEMINI_MODEL ?? "gemini-3.5-flash-lite"),
      providerOptions: { google: { thinkingConfig: { thinkingLevel: "low" } } },
      messages: [
        {
          role: "user",
          content: [
            { type: "file", mediaType: audio.type || "audio/webm", data: new Uint8Array(await audio.arrayBuffer()) },
            {
              type: "text",
              text: `Transcribe this voice message from a patient. It is most likely in ${LANGUAGE_NAMES[language] ?? language}. Write exactly what they said in the language they spoke, with numbers as digits. Output only the transcript. If there is no speech, output an empty string.`,
            },
          ],
        },
      ],
    });
    return Response.json({ text: text.trim() });
  } catch (e) {
    console.error("transcribe failed", e);
    return Response.json({ error: e instanceof Error ? e.message : "Transcription failed" }, { status: 500 });
  }
}
