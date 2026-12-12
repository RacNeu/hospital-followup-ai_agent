import { transcribe } from "@/lib/transcribe";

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
    return Response.json({ text: await transcribe(new Uint8Array(await audio.arrayBuffer()), audio.type || "audio/webm", language) });
  } catch (e) {
    console.error("transcribe failed", e);
    return Response.json({ error: e instanceof Error ? e.message : "Transcription failed" }, { status: 500 });
  }
}
