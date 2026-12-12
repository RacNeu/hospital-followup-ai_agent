import { RATE, speak } from "@/lib/pip/speak";
import { CRISIS_MESSAGE, EMERGENCY, FALL_MESSAGE } from "@/lib/seed";

const URGENT = new Set([EMERGENCY, FALL_MESSAGE, CRISIS_MESSAGE].flatMap((m) => Object.values(m)));

/** Pip's voice for one chat reply, as raw 16-bit mono sound that can play while it is still arriving. */
export async function POST(req: Request) {
  const { text } = ((await req.json().catch(() => null)) ?? {}) as { text?: string };
  if (typeof text !== "string" || !text.trim() || text.length > 700) return Response.json({ error: "Text of up to 700 characters is required" }, { status: 400 });
  // urgent messages are never spoken in a cute voice
  if (URGENT.has(text.trim())) return Response.json({ error: "Urgent messages are not read aloud by Pip" }, { status: 422 });
  const key = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  if (!key) return Response.json({ error: "Server is missing GOOGLE_GENERATIVE_AI_API_KEY" }, { status: 500 });
  try {
    return new Response(await speak(text.trim(), key), { headers: { "Content-Type": `audio/L16; rate=${RATE}; channels=1`, "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Pip's voice is resting" }, { status: 503 });
  }
}
