import { downloadVoice, latestUpdates, messagesAfter, readLink } from "@/lib/telegram";
import { transcribe } from "@/lib/transcribe";

const MAX_VOICE_BYTES = 5 * 1024 * 1024;

/** Text of one voice message in the linked chat. Kept apart from the poll because a slow transcription must never hold back other messages. */
export async function POST(req: Request) {
  const secret = process.env.TELEGRAM_BOT_TOKEN;
  if (!secret) return Response.json({ error: "Telegram is not set up here" }, { status: 503 });
  const body = (await req.json().catch(() => null)) as { link?: unknown; id?: unknown; language?: unknown } | null;
  const chatId = readLink(body?.link, secret);
  if (chatId === null) return Response.json({ error: "This page is not linked to a Telegram chat" }, { status: 403 });
  try {
    const voice = messagesAfter(await latestUpdates(), chatId, 0).find((u) => u.update_id === body?.id)?.message?.voice;
    if (!voice) return Response.json({ error: "Voice message not found" }, { status: 404 });
    if ((voice.file_size ?? 0) > MAX_VOICE_BYTES) return Response.json({ error: "Voice message is too long" }, { status: 413 });
    const text = await transcribe(await downloadVoice(voice.file_id), voice.mime_type ?? "audio/ogg", String(body?.language ?? "en"));
    return Response.json({ text });
  } catch (e) {
    console.error("telegram voice failed", e instanceof Error ? e.message : "unknown");
    return Response.json({ error: "Could not read the voice message" }, { status: 502 });
  }
}
