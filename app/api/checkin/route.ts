import { runCheckIn } from "@/lib/agent";
import type { ChatMsg, Patient } from "@/lib/types";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as {
    patient?: Patient;
    day?: number;
    patientText?: string;
    history?: ChatMsg[];
    prevWeightKg?: number | null;
  } | null;
  if (!body?.patient?.id || typeof body.day !== "number" || !body.patientText?.trim()) {
    return Response.json({ error: "patient, day and patientText are required" }, { status: 400 });
  }
  if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    return Response.json({ error: "Server is missing GOOGLE_GENERATIVE_AI_API_KEY" }, { status: 500 });
  }
  try {
    const checkIn = await runCheckIn(
      body.patient,
      body.day,
      body.patientText.slice(0, 2000),
      body.history ?? [],
      body.prevWeightKg ?? null,
    );
    return Response.json(checkIn);
  } catch (e) {
    console.error("checkin failed", e);
    return Response.json({ error: e instanceof Error ? e.message : "Agent failed" }, { status: 500 });
  }
}
