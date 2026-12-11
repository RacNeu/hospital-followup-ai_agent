import { runCompanion } from "@/lib/companion-agent";
import type { ChatMsg, Patient } from "@/lib/types";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { patient?: Patient; history?: ChatMsg[]; text?: string } | null;
  if (!body?.patient?.id || !body.text?.trim()) {
    return Response.json({ error: "patient and text are required" }, { status: 400 });
  }
  if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    return Response.json({ error: "Server is missing GOOGLE_GENERATIVE_AI_API_KEY" }, { status: 500 });
  }
  try {
    return Response.json(await runCompanion(body.patient, body.history ?? [], body.text.slice(0, 2000)));
  } catch (e) {
    console.error("companion failed", e);
    return Response.json({ error: e instanceof Error ? e.message : "Companion failed" }, { status: 500 });
  }
}
